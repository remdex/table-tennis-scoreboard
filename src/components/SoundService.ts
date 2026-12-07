import { defaultLanguage, type Language } from "./i18n";

/**
 * Simple sound service for playing audio cues during score changes
 */
export class SoundService {
  private readonly SLOT_SECONDS = 2; // 1s recording + 1s silence buffer per slot
  private readonly LEAD_IN_SECONDS = 0.1; // Start non-zero slots 0.3s early into preceding silence
  private readonly CLIP_PLAY_SECONDS = 1.2; // 1s speech + 0.2s extra tail into trailing silence
  private audioContext: AudioContext | null = null;
  private enabled: boolean = false;
  private audioQueue: Array<{ score: number; delay: number }> = [];
  private isProcessingQueue: boolean = false;
  private isIpadDevice: boolean = false;
  private preloadedAudio: HTMLAudioElement | null = null;
  private language: Language = defaultLanguage;
  private unlocked: boolean = false;
  private unlockListeners: Set<(unlocked: boolean) => void> = new Set();

  constructor() {
    // Only initialize audio context in browser environment
    if (typeof window !== 'undefined') {
      this.detectIpadDevice();
      this.initializeAudioContext();
      this.preloadAudio();
    }
  }

  private setUnlocked(val: boolean) {
    if (this.unlocked === val) return;
    this.unlocked = val;
    this.unlockListeners.forEach((cb) => cb(val));
  }

  public isAudioUnlocked(): boolean {
    return this.unlocked;
  }

  public onUnlockChange(cb: (unlocked: boolean) => void): () => void {
    this.unlockListeners.add(cb);
    cb(this.unlocked);
    return () => {
      this.unlockListeners.delete(cb);
    };
  }

  /**
   * Synchronously trigger unmuted 1s playback inside a user click gesture so
   * iOS/iPadOS Safari unlocks the HTMLAudioElement for later async payload events.
   */
  public unlock(): Promise<boolean> {
    if (typeof window === 'undefined') return Promise.resolve(false);

    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(() => { });
    }

    if (!this.preloadedAudio) {
      this.preloadAudio();
    }

    const audio = this.preloadedAudio;
    if (!audio) {
      return Promise.resolve(false);
    }

    try {
      audio.muted = false;
      audio.volume = 1;
      audio.currentTime = 0;
      const playSecondZero = () => {
        setTimeout(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.play().then(() => {
            setTimeout(() => {
              audio.pause();
            }, Math.round(this.CLIP_PLAY_SECONDS * 1000));
          }).catch(() => { });
        }, Math.round(this.CLIP_PLAY_SECONDS * 1000));
      };
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        return playPromise
          .then(() => {
            this.setUnlocked(true);
            playSecondZero();
            return true;
          })
          .catch(() => {
            this.setUnlocked(false);
            return false;
          });
      }
      this.setUnlocked(true);
      playSecondZero();
      return Promise.resolve(true);
    } catch {
      this.setUnlocked(false);
      return Promise.resolve(false);
    }
  }

  private detectIpadDevice() {
    // Detect iPad and iPad-style devices
    const userAgent = navigator.userAgent.toLowerCase();
    const isIpad = /ipad/.test(userAgent) ||
      (/macintosh/.test(userAgent) && 'ontouchend' in document);
    // Seems single mp3 solution works better on iPad
    this.isIpadDevice = false; // isIpad;
  }

  private initializeAudioContext() {
    try {
      // Create AudioContext only when needed and with user interaction
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.enabled = true;
    } catch (error) {
      console.warn('Audio not supported in this browser:', error);
      this.enabled = false;
    }
  }

  private getAudioSrc(): string {
    const base = import.meta.env.BASE_URL.replace(/\/?$/, "/");
    const file = this.language === "lt" ? "scores_lt.mp3" : "scores.mp3";
    return `${base}sound/${file}`;
  }

  public setLanguage(lang: Language) {
    if (this.language === lang) return;
    this.language = lang;
    if (typeof window !== 'undefined') {
      if (this.preloadedAudio) {
        this.preloadedAudio.pause();
        this.preloadedAudio.src = this.getAudioSrc();
        this.preloadedAudio.load();
      } else {
        this.preloadAudio();
      }
    }
  }

  private preloadAudio() {
    try {
      // Preload the consolidated scores audio file for current language
      this.preloadedAudio = new Audio();
      this.preloadedAudio.preload = 'auto';
      this.preloadedAudio.volume = 1;
      this.preloadedAudio.src = this.getAudioSrc();
      this.preloadedAudio.load();
    } catch (error) {
      console.warn('Error preloading audio:', error);
      this.preloadedAudio = null;
    }
  }

  /**
   * Play score announcement sounds for both players
   */
  public playScoreSound(player1Score: number, player2Score: number) {
    if (typeof window === 'undefined' || !this.enabled) return;

    try {
      this.audioQueue = [];

      // Add both scores to queue (do not clear queue)
      this.audioQueue.push({ score: player1Score, delay: 0 });

      if (!this.isIpadDevice) {
        this.audioQueue.push({ score: player2Score, delay: 0 });
      }

      // Start processing queue if not already running
      this.processAudioQueue();
    } catch (error) {
      console.warn('Error playing score sound:', error);
    }
  }

  /**
   * Process audio queue sequentially to ensure reliable playback on iOS
   */
  private async processAudioQueue() {
    if (this.isProcessingQueue) return;
    this.isProcessingQueue = true;
    try {
      while (this.audioQueue.length > 0) {
        const item = this.audioQueue.shift();
        if (!item) continue;
        if (item.delay > 0) {
          await new Promise(resolve => setTimeout(resolve, item.delay));
        }
        await this.playPlayerScoreAsync(item.score);
      }
    } catch (error) {
      console.warn('Error processing audio queue:', error);
    } finally {
      this.isProcessingQueue = false;
      // If new items were added while processing, process them now
      if (this.audioQueue.length > 0) {
        this.processAudioQueue();
      }
    }
  }

  /**
   * Ensure audio is preloaded, attempt to preload if not available
   */
  private async ensureAudioPreloaded(): Promise<HTMLAudioElement | null> {
    if (this.preloadedAudio) {
      return this.preloadedAudio;
    }

    // Try to preload audio if not already done
    try {
      this.preloadedAudio = new Audio();
      this.preloadedAudio.preload = 'auto';
      this.preloadedAudio.volume = 1;
      this.preloadedAudio.src = this.getAudioSrc();

      // Wait for audio to be ready
      return new Promise((resolve, reject) => {
        this.preloadedAudio!.oncanplaythrough = () => {
          resolve(this.preloadedAudio);
        };

        this.preloadedAudio!.onerror = () => {
          reject(new Error('Failed to preload audio'));
        };

        // Set a timeout to avoid hanging
        setTimeout(() => {
          reject(new Error('Audio preload timeout'));
        }, 5000);

        this.preloadedAudio!.load();
      });
    } catch (error) {
      console.warn('Error preloading audio on demand:', error);
      return null;
    }
  }

  /**
   * Play individual player score asynchronously
   */
  private playPlayerScoreAsync(score: number): Promise<void> {
    return new Promise(async (resolve, reject) => {
      try {
        // Use beep for iPad devices, consolidated MP3 file for others
        if (this.isIpadDevice) {
          this.playBeepSound(score).then(resolve).catch(reject);
        } else {
          // Ensure audio is preloaded
          const audio = await this.ensureAudioPreloaded();
          if (!audio) {
            reject(new Error('Audio not available'));
            return;
          }

          // Calculate start time in the consolidated audio file (2s per slot: 1s speech + 1s silence)
          // Start non-zero slots 0.3s earlier in the preceding silence so initial syllables never clip
          const slotIndex = score <= 16 ? score : 17;
          const leadIn = slotIndex > 0 ? this.LEAD_IN_SECONDS : 0;
          const startTime = slotIndex * this.SLOT_SECONDS - leadIn;
          const playDurationMs = Math.round((this.CLIP_PLAY_SECONDS + leadIn) * 1000);

          // Set current time to start position
          audio.currentTime = startTime;

          audio.play()
            .then(() => {
              this.setUnlocked(true);
              // Stop after clip (+ lead-in) finishes and resolve
              setTimeout(() => {
                audio.pause();
                resolve();
              }, playDurationMs);
            })
            .catch((err) => {
              if (err?.name === 'NotAllowedError') {
                this.setUnlocked(false);
              }
              reject(err);
            });
        }

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Play a beep sound for iPad devices using Web Audio API
   */
  private playBeepSound(score: number): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        if (!this.audioContext) {
          reject(new Error('Audio context not available'));
          return;
        }

        // Resume audio context if it's suspended
        if (this.audioContext.state === 'suspended') {
          this.audioContext.resume();
        }

        // Create oscillator and gain nodes
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // Calculate frequency based on score (higher scores = higher pitch)
        const baseFreq = 400; // Base frequency
        const frequency = baseFreq + (score * 25); // Increase frequency by 50Hz per point

        oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
        oscillator.type = 'sine';

        // Set volume envelope for maximum volume beep
        gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(1.0, this.audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);

        // Play the beep sound
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);

        // Resolve after the sound finishes
        setTimeout(() => {
          resolve();
        }, 350); // Slightly longer than sound duration

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Play a different sound for corrections (lower pitch)
   */
  public playCorrectionSound() {
    if (typeof window === 'undefined' || !this.enabled || !this.audioContext) return;

    try {
      // Resume audio context if it's suspended
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      // Create a lower pitched beep for corrections
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      // Configure the correction sound (lower pitch)
      oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime); // 400Hz tone
      oscillator.type = 'sine';

      // Set volume envelope
      gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.2, this.audioContext.currentTime + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.15);

      // Play the sound
      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + 0.15);

    } catch (error) {
      console.warn('Error playing correction sound:', error);
    }
  }

  /**
   * Play a special sound for game wins
   */
  public playWinSound(winner: 'player1' | 'player2' = 'player1') {
    if (typeof window === 'undefined' || !this.enabled) return;

    // Add 3 second delay before playing win sound
    setTimeout(async () => {
      try {
        if (this.isIpadDevice) {
          // Play a special beep sequence for win on iPad
          this.playWinBeepSequence(winner);
        } else {
          // Ensure audio is preloaded
          const audio = await this.ensureAudioPreloaded();
          if (!audio) {
            console.warn('Audio not available for win sound');
            return;
          }

          // Use consolidated audio file with time-based playback (2s per slot, 0.3s lead-in)
          const slotIndex = winner === 'player1' ? 18 : 19; // 36s for home_won, 38s for guest_won
          const startTime = slotIndex * this.SLOT_SECONDS - this.LEAD_IN_SECONDS;
          const playDurationMs = Math.round((this.CLIP_PLAY_SECONDS + this.LEAD_IN_SECONDS) * 1000);

          // Set current time to start position
          audio.currentTime = startTime;

          audio.play()
            .then(() => {
              this.setUnlocked(true);
              // Stop after clip (+ lead-in) finishes
              setTimeout(() => {
                audio.pause();
              }, playDurationMs);
            })
            .catch(error => {
              if (error?.name === 'NotAllowedError') {
                this.setUnlocked(false);
              }
              console.warn(`Error playing win sound for ${winner}:`, error);
            });
        }

      } catch (error) {
        console.warn('Error playing win sound:', error);
      }
    }, 3000); // 3 second delay
  }

  /**
   * Play a celebratory beep sequence for win on iPad devices
   */
  private playWinBeepSequence(winner: 'player1' | 'player2') {
    if (!this.audioContext) return;

    try {
      // Resume audio context if it's suspended
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }

      // Define different sequences for each player
      const frequencies = winner === 'player1'
        ? [523, 659, 784, 1047] // C5, E5, G5, C6 - ascending melody
        : [1047, 784, 659, 523]; // C6, G5, E5, C5 - descending melody

      // Play sequence of beeps
      frequencies.forEach((freq, index) => {
        const startTime = this.audioContext!.currentTime + (index * 0.2);

        const oscillator = this.audioContext!.createOscillator();
        const gainNode = this.audioContext!.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext!.destination);

        oscillator.frequency.setValueAtTime(freq, startTime);
        oscillator.type = 'sine';

        // Set volume envelope
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.4, startTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.01, startTime + 0.18);

        // Play the beep
        oscillator.start(startTime);
        oscillator.stop(startTime + 0.18);
      });

    } catch (error) {
      console.warn('Error playing win beep sequence:', error);
    }
  }

  /**
   * Enable or disable sound
   */
  public setEnabled(enabled: boolean) {
    this.enabled = enabled && !!this.audioContext;
  }

  /**
   * Check if sound is available and enabled
   */
  public isEnabled(): boolean {
    return this.enabled && !!this.audioContext;
  }
}

// Export a singleton instance with safe initialization
let soundServiceInstance: SoundService | null = null;

export const soundService = (() => {
  if (typeof window !== 'undefined' && !soundServiceInstance) {
    soundServiceInstance = new SoundService();
  }
  return soundServiceInstance || {
    playScoreSound: () => { },
    playCorrectionSound: () => { },
    playWinSound: () => { },
    setEnabled: () => { },
    isEnabled: () => false,
    setLanguage: (_lang: Language) => { },
    isAudioUnlocked: () => false,
    onUnlockChange: (_cb: (unlocked: boolean) => void) => () => { },
    unlock: async () => false,
  };
})();
