# AI Journal Application built with Cloudflare workers

a simple ai journal app built for the cloudflare assignment. clean, minimal, and actually works.

## what it does

it's a chat-based journal where you talk to an ai that remembers your previous entries. write about your day, your thoughts, whatever — the ai responds thoughtfully and tracks patterns in your mood over time.

## tech stack

- **cloudflare workers** - serverless backend
- **durable objects** - persistent state and memory
- **workers ai** - llama 3.3 70b for responses
- **custom agent pattern** - inspired by cloudflare's agents sdk
- **typescript** - because types matter

## key features

- **memory** - ai remembers your last 5 entries for context
- **mood tracking** - automatically detects and categorizes your emotions
- **stats dashboard** - see your journaling patterns over time
- **persistent storage** - all entries saved in durable objects
- **minimal ui** - clean black and white design, zero distractions

## how it works

the app uses a custom agent pattern built on top of durable objects:

1. **state management** - all journal entries persist in durable object storage
2. **context window** - last 5 entries sent to llama 3.3 for contextual responses
3. **mood analysis** - separate ai call analyzes sentiment and tags
4. **sql emulation** - basic query layer for searching entries

## architecture

```
user → worker (index.ts)
       ↓
   journal agent (durable object)
       ↓
   ├─→ workers ai (llama 3.3)
   ├─→ state storage
   └─→ sql layer
```

## running locally

```bash
npm install
npm run dev
```

visit `http://localhost:8787` and start journaling.

## deploying

```bash
npm run deploy
```

## cloudflare assignment requirements

✅ llm - llama 3.3 70b via workers ai  
✅ workflow - agent pattern with durable objects  
✅ user input - chat interface  
✅ memory - persistent state + context window  


---

built with cloudflare workers, durable objects, and workers ai. EXCITED TO JOIN CLOUDFLARE

