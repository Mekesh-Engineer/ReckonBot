import type { Request, Response } from 'express';
import { logger } from '../utils/logger.js';

/**
 * Server-Sent Events (SSE) Broker Service.
 *
 * Manages connected SSE clients and broadcasts telemetry updates
 * to all subscribers on `/api/bot1/events`.
 */
class SSEBrokerService {
  private clients: Map<string, Response> = new Map();
  private clientCounter = 0;

  /**
   * Register a new SSE client connection.
   * Sets required SSE headers and sends an initial connection event.
   */
  addClient(req: Request, res: Response): string {
    const clientId = `sse-${++this.clientCounter}`;

    // Set SSE headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': '*',
    });

    // Send initial connection event
    res.write(`event: connected\ndata: ${JSON.stringify({ clientId, timestamp: new Date().toISOString() })}\n\n`);

    // Store client
    this.clients.set(clientId, res);

    // Clean up on disconnect
    req.on('close', () => {
      this.clients.delete(clientId);
      logger.debug({ clientId }, 'SSE client disconnected');
    });

    logger.info({ clientId, totalClients: this.clients.size }, 'SSE client connected');
    return clientId;
  }

  /**
   * Broadcast a telemetry event to all connected SSE clients.
   */
  broadcast(event: string, data: unknown): void {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

    for (const [clientId, res] of this.clients) {
      try {
        res.write(payload);
      } catch {
        this.clients.delete(clientId);
        logger.warn({ clientId }, 'Removed stale SSE client');
      }
    }
  }

  /**
   * Get the number of currently connected SSE clients.
   */
  getClientCount(): number {
    return this.clients.size;
  }
}

/** Singleton instance */
export const sseBroker = new SSEBrokerService();
