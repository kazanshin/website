// The pen strokes use the same coordinate system as the two Seoul illustrations.
(() => {
  const desk = document.querySelector('.desk');
  const frame = document.createElement('div');
  frame.className = 'desk-frame';
  desk.before(frame);
  frame.append(desk);
  // Keep the two hotspots outside the summary so they work as independent buttons.
  frame.insertAdjacentHTML('beforeend', `
    <div class="desk-sketch">
      <svg aria-hidden="true" viewBox="0 0 1260 1008">
        <defs>
          <linearGradient id="pencil-trail">
            <stop stop-color="#fff9cc"/>
            <stop offset=".45" stop-color="#ffe298" stop-opacity=".62"/>
            <stop offset="1" stop-color="#ffcc47" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <g class="desk-sky">
          <g class="desk-star">
            <path fill="url(#pencil-trail)" d="M0 0 Q28-6 287 0 Q110 3 0 4Z M51 9 234 8 93 11Z M100-8 319-7 126-6Z"/>
            <path fill="#fff9dc" d="M0-28Q2-2 22 0Q3 3 0 26Q-3 3-20 0Q-3-2 0-28"/>
            <path stroke="#ffdc7f" stroke-width="5" stroke-linecap="round" d="M46 8h1m30-19h1m57 26h1m34-28h1"/>
          </g>
          <g class="desk-windows">
            <path d="M788 590h11v7h-12Z"/>
            <path d="M738 479h10v6l-10 1Z"/>
            <path d="M562 594h15l-1 7h-14Z"/>
            <path d="M393 516h21v6l-21 1Z"/>
            <path d="M331 548h13v8h-12Z"/>
            <path d="M205 434h10v14h-10Z"/>
          </g>
        </g>
        <g class="desk-steam">
          <path class="wisp" pathLength="1" d="M904 478 C931 445 877 427 901 391 S905 345 895 333"/>
          <path class="wisp" pathLength="1" d="M995 471 C975 443 1032 410 1003 375 S997 338 1013 310"/>
          <path class="wisp" pathLength="1" d="M951 475 C934 455 965 434 953 412 T951 379"/>
          <path class="curl" pathLength="1" d="M948 359 C939 331 989 328 991 299 C993 268 950 262 930 283 Q921 294 924 302"/>
          <path class="curl accent" pathLength="1" d="M954 361 Q952 347 976 332 M984 280 Q956 255 929 284"/>
          <path class="ink-drop" d="M952 373q11 0 9 10q-2 9-11 7q-9-3-6-10q2-6 8-7Z"/>
        </g>
      </svg>
      <button class="desk-cup" type="button" aria-label="Warm up the coffee"></button>
      <button class="desk-moon" type="button" aria-label="Make a wish on a shooting star"></button>
    </div>`);

  const mug = frame.querySelector('.desk-cup');
  const moon = frame.querySelector('.desk-moon');
  const steam = frame.querySelector('.desk-steam');
  const sky = frame.querySelector('.desk-sky');
  let waiting, cooling, fading;

  function draw(group) {
    group.classList.add('drawn');
    for (const stroke of group.getAnimations({subtree: true})) stroke.currentTime = 0;
  }
  function warm() {
    clearTimeout(waiting);
    clearTimeout(cooling);
    draw(steam);
    cooling = setTimeout(() => steam.classList.remove('drawn'), 4500);
  }
  mug.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') waiting = setTimeout(warm, 1600);
  });
  mug.addEventListener('pointerleave', () => clearTimeout(waiting));
  mug.addEventListener('click', warm);
  moon.addEventListener('click', () => {
    clearTimeout(fading);
    sky.classList.remove('settled');
    draw(sky);
    fading = setTimeout(() => sky.classList.add('settled'), 5350);
  });
  desk.addEventListener('toggle', () => {
    if (!desk.open) return;
    clearTimeout(waiting);
    steam.classList.remove('drawn');
  });
  new MutationObserver(() => {
    if (document.documentElement.dataset.theme !== 'night') sky.classList.remove('drawn');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
})();
