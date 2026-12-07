import { type Setter } from "solid-js";
import { BacklogEventType, GameMode, type BacklogEvent, type MatchState } from "./common";

export class BacklogService {
  private url: string;
  private pollIntervalMs: number;
  private timeoutId: number | null = null;
  private running: boolean = false;
  private isFetching: boolean = false;
  private lastFetchedTimestamp: string = "";

  constructor(
    url: string,
    private setMatchState: Setter<MatchState>,
    private setMode: Setter<GameMode>,
    private player1Scored: () => void,
    private player2Scored: () => void,
    private player1Correction: () => void,
    private player2Correction: () => void,
    private newGame: () => void,
    pollIntervalMs: number = 500
  ) {
    this.url = url;
    this.pollIntervalMs = pollIntervalMs;
  }

  start() {
    if (this.running) {
      this.stop();
    }

    this.running = true;
    // Fetch immediately, then wait 500ms after each request completes
    this.poll();
  }

  stop() {
    this.running = false;
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  private async poll() {
    if (!this.running || this.isFetching) {
      return;
    }

    this.isFetching = true;
    try {
      await this.fetchEvents();
    } finally {
      this.isFetching = false;
      if (this.running) {
        this.timeoutId = window.setTimeout(() => {
          this.timeoutId = null;
          this.poll();
        }, this.pollIntervalMs);
      }
    }
  }

  private async fetchEvents() {
    try {
      // Simple GET with no Content-Type header avoids CORS OPTIONS preflight
      const response = await fetch(this.url, {
        method: "GET",
      });

      if (!this.running) {
        return;
      }

      if (!response.ok) {
        console.warn(`Backlog service: HTTP error ${response.status}`);
        return;
      }

      const events: BacklogEvent[] = await response.json();

      if (!this.running) {
        return;
      }

      if (!Array.isArray(events)) {
        console.warn("Backlog service: Invalid response format");
        return;
      }

      // Filter events newer than the last fetched timestamp
      const newEvents = events.filter(
        (event) => event.timestamp > this.lastFetchedTimestamp
      );

      // Sort events by timestamp to ensure proper order
      newEvents.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

      // Apply each event
      for (const event of newEvents) {
        this.applyEvent(event);
      }

      // Update last fetched timestamp if we have new events
      if (newEvents.length > 0) {
        this.lastFetchedTimestamp = newEvents[newEvents.length - 1].timestamp;
      }
    } catch (error) {
      console.warn("Backlog service: Failed to fetch events", error);
    }
  }

  private applyEvent(event: BacklogEvent) {
    console.log("Applying backlog event:", event);

    switch (event.type) {
      case BacklogEventType.Player1Scored:
        this.player1Scored();
        break;

      case BacklogEventType.Player2Scored:
        this.player2Scored();
        break;

      case BacklogEventType.Player1Decrease:
        this.player1Correction();
        break;

      case BacklogEventType.Player2Decrease:
        this.player2Correction();
        break;

      case BacklogEventType.RestartGame:
        this.newGame();
        break;

      default:
        console.warn("Backlog service: Unknown event type", event.type);
    }
  }

  updateUrl(newUrl: string) {
    if (this.url === newUrl) {
      return;
    }
    this.url = newUrl;
    // Reset timestamp when URL changes to ensure we get all events
    this.lastFetchedTimestamp = "";
  }

  updatePollInterval(newIntervalMs: number) {
    if (this.pollIntervalMs === newIntervalMs) {
      return;
    }
    this.pollIntervalMs = newIntervalMs;
    if (this.running && this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = window.setTimeout(() => {
        this.timeoutId = null;
        this.poll();
      }, this.pollIntervalMs);
    }
  }
}
