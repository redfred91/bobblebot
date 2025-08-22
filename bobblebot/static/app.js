const form = document.getElementById("form");
const input = document.getElementById("input");
const bubble = document.getElementById("bubble");
const avatar = document.getElementById("avatar");
const temp = document.getElementById("temp");
const tempval = document.getElementById("tempval");
if (temp && tempval){ temp.addEventListener("input", ()=> tempval.textContent = Number(temp.value).toFixed(2)); }

function setThinking(on){ avatar.classList.toggle("thinking", !!on); }
function setTalking(on){ avatar.classList.toggle("talking", !!on); }
function bobble(on){ avatar.classList.toggle("bobble", !!on); }

function typewriter(el, text, speed = 12) {
  el.textContent = "";
  let i = 0;
  return new Promise(resolve => {
    const tick = () => {
      el.textContent += text.slice(i, i+3);
      i += 3;
      if (i < text.length) setTimeout(tick, speed);
      else resolve();
    };
    tick();
  });
}

async function askLLM(message) {
  const res = await fetch("/chat", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ message })
  });
  const data = await res.json().catch(()=> ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data.reply;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = input.value.trim();
  if (!q) return;
  input.value = "";
  bubble.textContent = "";

  bobble(true); setThinking(true); setTalking(false);
  await typewriter(bubble, `You: ${q}\n\nThinking…`, 3);

  try {
    const reply = await askLLM(q);
    setThinking(false); setTalking(true); bobble(false);
    await typewriter(bubble, `🤖: ${reply}`, 1);
  } catch (err) {
    setThinking(false); setTalking(false); bobble(false);
    bubble.textContent = `Error: ${err.message}`;
  } finally {
    setTalking(false);
  }
});

input.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") form.requestSubmit();
});
