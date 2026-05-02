import type { AgentContext } from "./types";
import { getWeatherTool } from "./getWeather";
import { getUserTimezoneTool } from "./getUserTimezone";
import { calculateTool } from "./calculate";
import { makeScheduleTaskTool } from "./scheduleTask";
import { makeGetScheduledTasksTool } from "./getScheduledTasks";
import { makeCancelScheduledTaskTool } from "./cancelScheduledTask";

export function buildTools(agent: AgentContext) {
  return {
    getWeather: getWeatherTool,
    getUserTimezone: getUserTimezoneTool,
    calculate: calculateTool,
    scheduleTask: makeScheduleTaskTool(agent),
    getScheduledTasks: makeGetScheduledTasksTool(agent),
    cancelScheduledTask: makeCancelScheduledTaskTool(agent)
  };
}
