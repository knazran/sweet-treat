import { runCase, type HarnessResult } from "./harness.ts";
import { judge } from "./judge.ts";
import { CASES, type Check } from "./cases.ts";

const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

const pass = (s: string) => `${GREEN}PASS${RESET} ${s}`;
const fail = (s: string) => `${RED}FAIL${RESET} ${s}`;
const dim = (s: string) => `${DIM}${s}${RESET}`;

async function runCheck(check: Check, result: HarnessResult): Promise<boolean> {
  if (check.type === "binary") {
    const ok = check.check(result);
    console.log(`  ${ok ? pass(check.description) : fail(check.description)}`);
    return ok;
  }

  let judgeResult: { verdict: boolean; reason: string };
  try {
    judgeResult = await judge(check.question(result), check.context(result));
  } catch (err) {
    console.log(`  ${RED}ERROR${RESET} ${check.description} — judge failed: ${(err as Error).message}`);
    return false;
  }

  const label = judgeResult.verdict ? pass(check.description) : fail(check.description);
  console.log(`  ${label}`);
  console.log(dim(`    Judge: "${judgeResult.reason}"`));
  return judgeResult.verdict;
}

async function main() {
  console.log(`\n${BOLD}Can I Have Sweet Treat - NaMi Eval Harness${RESET}`);
  console.log("─".repeat(50));

  let totalChecks = 0;
  let passedChecks = 0;

  for (const testCase of CASES) {
    console.log(`\n${BOLD}[${testCase.id}] ${testCase.name}${RESET}`);
    console.log(dim(`  Input: "${testCase.userMessage}"`));

    let result: HarnessResult;
    try {
      result = await runCase(testCase.userMessage);
    } catch (err) {
      console.log(`  ${RED}ERROR${RESET} harness threw: ${(err as Error).message}`);
      continue;
    }

    console.log(dim(`  Steps: ${result.stepCount} | Tool calls: ${result.toolCalls.length}`));
    if (result.text) {
      const preview = result.text.slice(0, 120).replace(/\n/g, " ");
      console.log(dim(`  Response: "${preview}${result.text.length > 120 ? "..." : ""}"`));
    }

    for (const check of testCase.checks) {
      totalChecks++;
      const ok = await runCheck(check, result);
      if (ok) passedChecks++;
    }
  }

  const allPassed = passedChecks === totalChecks;
  console.log(`\n${"─".repeat(50)}`);
  console.log(
    `${BOLD}Results: ${allPassed ? GREEN : RED}${passedChecks}/${totalChecks} checks passed${RESET}`,
  );
  console.log();

  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
