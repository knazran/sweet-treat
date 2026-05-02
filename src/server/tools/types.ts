export interface AgentContext {
  sql<T = Record<string, string | number | boolean | null>>(
    strings: TemplateStringsArray,
    ...values: (string | number | boolean | null)[]
  ): T[];
  schedule(
    input: unknown,
    callback: string,
    payload: unknown,
    opts?: { idempotent?: boolean }
  ): void;
  getSchedules(): unknown[];
  cancelSchedule(id: string): void;
}
