// What a request cost, from the usage Anthropic returns. US dollars per million tokens:
// [input, output, cache write (5 minutes), cache write (1 hour), cache read].
// Check against https://platform.claude.com/docs/en/about-claude/pricing when a model changes.
export const PRICES = {
  'claude-sonnet-5': [2, 10, 2.5, 4, 0.2],
  'claude-haiku-5-5': [0.1, 0.5, 0.125, 0.2, 0.01], // prompts up to 100,000 tokens
};

// Returns null for a model with no price listed, so the log says so instead of guessing.
export function estimateCost(model, usage = {}) {
  const price = PRICES[model];
  if (!price) return null;
  const [input, output, write5m, write1h, read] = price;
  const written = usage.cache_creation_input_tokens || 0;
  const written1h = usage.cache_creation?.ephemeral_1h_input_tokens || 0;
  return ((usage.input_tokens || 0) * input + (usage.output_tokens || 0) * output
    + (written - written1h) * write5m + written1h * write1h + (usage.cache_read_input_tokens || 0) * read) / 1_000_000;
}
