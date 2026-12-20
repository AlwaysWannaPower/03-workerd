import { Bindings } from './app';

export class Counter {
  private readonly state: DurableObjectState;

  constructor(state: DurableObjectState, _env: Bindings) {
    this.state = state;
  }

  async fetch(_request: Request): Promise<Response> {
    const current = (await this.state.storage.get<number>('count')) ?? 0;
    const next = current + 1;
    await this.state.storage.put('count', next);

    return Response.json({ count: next });
  }
}
