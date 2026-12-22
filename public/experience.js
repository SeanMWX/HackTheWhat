const DURATION = 25_000;
let experience;

export function openExperience() {
  experience ??= createExperience();
  if (!experience.open) experience.showModal();
}

function createExperience() {
  const dialog = document.createElement("dialog");
  dialog.className = "experience";
  dialog.setAttribute("aria-label", "Afterimage 后像体验");
  dialog.innerHTML = `
    <section class="experience-intro">
      <a class="wordmark" href="#lookbook">HackTheWhat</a>
      <div class="experience-copy">
        <h2 class="display" lang="en">Afterimage</h2>
        <p id="experience-hint">看着猫鼻子上方的小白点。<br>25 秒后，画面会变白。</p>
        <button class="experience-play" autofocus aria-describedby="experience-hint">
          <span aria-hidden="true"></span>开始体验
        </button>
      </div>
      <a class="experience-back" href="#lookbook">返回画报</a>
    </section>
    <section class="experience-watch" hidden>
      <img src="/images/meow.png" alt="眯眼笑的猫，鼻子上方有一个小白点" width="1254" height="1254">
      <div class="experience-clock">
        <span role="timer" aria-label="剩余时间">00:25</span>
        <div class="experience-line"></div>
      </div>
      <button class="experience-exit">退出</button>
    </section>
    <section class="experience-wall" aria-label="画面已变白，请看中央的小点" hidden>
      <button class="experience-replay">再试一次 <span aria-hidden="true">↻</span></button>
      <a class="experience-back" href="#lookbook">回到画报 <span aria-hidden="true">↖</span></a>
    </section>
    <button class="experience-close" aria-label="关闭后像体验"></button>`;

  const [intro, watch, wall] = dialog.querySelectorAll("section");
  const start = dialog.querySelector(".experience-play");
  const exit = dialog.querySelector(".experience-exit");
  const replay = dialog.querySelector(".experience-replay");
  const timer = dialog.querySelector('[role="timer"]');
  const line = dialog.querySelector(".experience-line");
  const image = dialog.querySelector("img");
  let frame;

  function show(screen) {
    cancelAnimationFrame(frame);
    intro.hidden = screen !== intro;
    watch.hidden = screen !== watch;
    wall.hidden = screen !== wall;
    dialog.classList.toggle("is-white", screen === wall);
    dialog.scrollTop = 0;
  }

  function begin() {
    if (!image.complete || !image.naturalWidth) return;
    show(watch);
    exit.focus({ preventScroll: true });
    const deadline = performance.now() + DURATION;

    function tick() {
      if (!dialog.open) return;
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        show(wall);
        replay.focus({ preventScroll: true });
        return;
      }

      const label = "00:" + String(Math.ceil(remaining / 1000)).padStart(2, "0");
      if (timer.textContent !== label) timer.textContent = label;
      line.style.transform = "scaleX(" + remaining / DURATION + ")";
      frame = requestAnimationFrame(tick);
    }

    tick();
  }

  // Don't start the countdown until the actual print is available.
  start.disabled = !image.complete;
  image.onload = () => { start.disabled = false; };
  image.onerror = () => {
    start.disabled = true;
    dialog.querySelector("#experience-hint").textContent = "图片加载失败，请刷新页面后重试。";
  };
  start.addEventListener("click", begin);
  replay.addEventListener("click", begin);
  const close = () => dialog.close();
  exit.addEventListener("click", close);
  dialog.querySelector(".experience-close").addEventListener("click", close);
  dialog.querySelectorAll("a").forEach(link => link.addEventListener("click", close));
  dialog.addEventListener("close", () => show(intro));
  window.addEventListener("hashchange", close);

  // A background tab should never reopen to an unexpected white screen.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && dialog.open && !watch.hidden) {
      show(intro);
      start.focus({ preventScroll: true });
    }
  });
  document.body.append(dialog);
  return dialog;
}
