import type { Snippet } from '../engine/types'

// ============================================================================
// PLACEHOLDER SNIPPETS FOR LOCAL TESTING ONLY
// ============================================================================
// These 12 entries exist so the full game flow can be tested on localhost.
// DELETE this file's contents (or the whole array) once the real faulty
// Python snippets are pasted in — `snippets.ts` is the single source of truth.
//
// Authoring rules for every snippet:
//   - bugLine:       0-based index of the buggy line
//   - bugMatch:      the exact token text that is the bug (single token)
//   - bugOccurrence: optional 0-based nth occurrence of bugMatch on the line
//   - explanation:   shown to players after the round; teach the concept
// ============================================================================

export const EXAMPLE_SNIPPETS: Snippet[] = [
  {
    id: 'ex-int-1',
    title: 'Age Math',
    topic: 'int',
    difficulty: 1,
    code: 'age = "17"\nnext_year = age + 1\nprint(next_year)',
    bugLine: 1,
    bugMatch: '+',
    explanation: 'age is a str ("17"), and Python cannot add a str and an int. Fix: next_year = int(age) + 1.',
  },
  {
    id: 'ex-float-1',
    title: 'Shop Total',
    topic: 'float',
    difficulty: 1,
    code: 'price = 4.50\ndiscount = 0.2\ntotal = price - price * discount\nprint("Total: " + total)',
    bugLine: 3,
    bugMatch: '+',
    explanation: 'You cannot concatenate a str with a float. Fix: print(f"Total: {total}") or print("Total: " + str(total)).',
  },
  {
    id: 'ex-str-1',
    title: 'Greeting',
    topic: 'str',
    difficulty: 1,
    code: 'name = "nova"\ngreeting = "Hello, " + name + "!"\nprint(greetng)',
    bugLine: 2,
    bugMatch: 'greetng',
    explanation: 'NameError: the variable is spelled greetng but it was defined as greeting. Variable names must match exactly.',
  },
  {
    id: 'ex-bool-1',
    title: 'Ready Check',
    topic: 'bool',
    difficulty: 1,
    code: 'is_ready = True\nif is_ready = True:\n    print("Go!")',
    bugLine: 1,
    bugMatch: '=',
    explanation: '= assigns a value, == compares two values. Inside if you need the comparison operator ==.',
  },
  {
    id: 'ex-ops-1',
    title: 'Club Entry',
    topic: 'operators',
    difficulty: 1,
    code: 'age = 15\nhas_pass = True\nif age >= 13 and not has_pass:\n    print("Entry granted")',
    bugLine: 2,
    bugMatch: 'not',
    explanation: 'not has_pass flips the boolean, so entry is granted only WITHOUT a pass. The logic should be: age >= 13 and has_pass.',
  },
  {
    id: 'ex-if-1',
    title: 'Grade Checker',
    topic: 'if',
    difficulty: 1,
    code: 'score = 85\nif score > 90:\n    print("A")\nelif score > 80:\n    print("B")\nelse score > 70:\n    print("C")',
    bugLine: 4,
    bugMatch: 'else',
    explanation: 'else cannot have a condition. To test another condition use elif score > 70: instead.',
  },
  {
    id: 'ex-for-1',
    title: 'Sum Loop',
    topic: 'for',
    difficulty: 1,
    code: 'total = 0\nfor i in range(1, 5)\n    total += i\nprint(total)',
    bugLine: 1,
    bugMatch: ':',
    explanation: 'SyntaxError: a for loop header must end with a colon, e.g. for i in range(1, 5):',
  },
  {
    id: 'ex-while-1',
    title: 'Countdown',
    topic: 'while',
    difficulty: 1,
    code: 'count = 3\nwhile count > 0:\n    print(count)\nprint("Liftoff!")',
    bugLine: 2,
    bugMatch: 'count',
    explanation: 'count never changes inside the loop, so the condition stays True forever — an infinite loop. Add count -= 1 inside the loop.',
  },
  {
    id: 'ex-int-2',
    title: 'Score Parse',
    topic: 'int',
    difficulty: 2,
    code: 'score = int("12.5")\nprint(score + 1)',
    bugLine: 0,
    bugMatch: 'int',
    explanation: 'int("12.5") raises ValueError because "12.5" is not a whole number. Use float("12.5") first, then int() if you need to truncate.',
  },
  {
    id: 'ex-str-2',
    title: 'Clean Name',
    topic: 'str',
    difficulty: 2,
    code: 'name = " nova "\nclean = name.strip\nprint(clean.upper())',
    bugLine: 1,
    bugMatch: 'strip',
    explanation: 'name.strip without () does not call the method — it just refers to it. Fix: clean = name.strip().',
  },
  {
    id: 'ex-ops-2',
    title: 'Admin Panel',
    topic: 'operators',
    difficulty: 2,
    code: 'logged_in = False\nis_admin = True\nif logged_in or is_admin:\n    print("Welcome to admin panel")',
    bugLine: 2,
    bugMatch: 'or',
    explanation: 'or lets someone in when EITHER value is True, so a non-logged-in admin passes. Both must be True: use and.',
  },
  {
    id: 'ex-while-2',
    title: 'Step Down',
    topic: 'while',
    difficulty: 3,
    code: 'n = 10\nwhile n != 0:\n    n = n - 3\nprint("done")',
    bugLine: 1,
    bugMatch: '!=',
    explanation: 'n goes 10, 7, 4, 1, -2... it skips 0, so n != 0 never becomes False — infinite loop. Use while n > 0: for countdowns that skip values.',
  },
]
