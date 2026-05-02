export interface AgentContext {
  schedule(
    input: unknown,
    callback: string,
    payload: unknown,
    opts?: { idempotent?: boolean }
  ): void;
  getSchedules(): unknown[];
  cancelSchedule(id: string): void;
}
