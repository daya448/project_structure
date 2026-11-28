// Validates every lesson in src/lessons against lesson.schema.json,
// plus a few rules the schema can't express.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'lessons');
const schema = JSON.parse(readFileSync(join(dir, 'lesson.schema.json'), 'utf8'));
const validate = new Ajv({ allErrors: true }).compile(schema);

// Step counts per difficulty from the design spec (section 7.1).
const STEP_RANGE = { 1: [3, 4], 2: [5, 7], 3: [8, 10] };

let failed = 0;
const ids = new Set();
const files = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'lesson.schema.json');

for (const file of files) {
  const errors = [];
  let lesson;
  try {
    lesson = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  } catch (e) {
    errors.push(`invalid JSON: ${e.message}`);
  }
  if (lesson) {
    if (!validate(lesson)) {
      for (const err of validate.errors) errors.push(`${err.instancePath || '/'} ${err.message}`);
    } else {
      if (`${lesson.id}.json` !== file) errors.push(`id "${lesson.id}" must match file name`);
      if (ids.has(lesson.id)) errors.push(`duplicate id "${lesson.id}"`);
      ids.add(lesson.id);
      const [min, max] = STEP_RANGE[lesson.difficulty];
      const n = lesson.steps.length;
      if (n < min || n > max) errors.push(`difficulty ${lesson.difficulty} needs ${min}-${max} steps, has ${n}`);
    }
  }
  if (errors.length) {
    failed++;
    console.error(`✗ ${file}`);
    for (const e of errors) console.error(`    ${e}`);
  } else {
    console.log(`✓ ${file}`);
  }
}

if (failed) {
  console.error(`\n${failed} lesson file(s) failed validation.`);
  process.exit(1);
}
console.log(`\nAll ${files.length} lessons valid.`);
