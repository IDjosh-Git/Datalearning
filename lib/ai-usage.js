// Operational logging deliberately excludes identity, prompts, answers and files.
export function recordAIUsage(surface,provider,usage,elapsedMs,ok=true,{firstTextMs=null,outcome=ok?'completed':'failed'}={}){
 const bounded=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?Math.min(100000000,Math.round(n)):null;
 const event={event:'datalearning_ai_usage',surface,provider,ok:Boolean(ok),durationMs:bounded(elapsedMs),firstTextMs:bounded(firstTextMs),outcome:['completed','failed','cancelled','guide'].includes(outcome)?outcome:'failed',inputTokens:bounded(usage?.input_tokens??usage?.prompt_tokens),outputTokens:bounded(usage?.output_tokens??usage?.completion_tokens),totalTokens:bounded(usage?.total_tokens)};
 console.info(JSON.stringify(event));return event;
}
