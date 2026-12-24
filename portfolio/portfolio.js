const clock = document.querySelector('#clock');
const seoulTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit'
});
function showTime() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = seoulTime.format(now);
  document.querySelector('#year').textContent = now.getFullYear();
  setTimeout(showTime, 60000 - now.getTime() % 60000);
}
showTime();
clock.hidden = false;

const appearance = document.querySelector('.appearance');
appearance.hidden = false;
appearance.addEventListener('keydown', event => {
  if (event.key === 'Escape' && appearance.open) {
    appearance.open = false;
    appearance.querySelector('summary').focus();
  }
});
function dismissPicker(event) {
  if (!appearance.contains(event.target)) appearance.open = false;
}
document.addEventListener('pointerdown', dismissPicker);
document.addEventListener('focusin', dismissPicker);

const projects = Array.from(document.querySelectorAll('.project'));
const expand = document.querySelector('.expand');
function updateExpandButton() {
  const allOpen = projects.every(project => project.open);
  expand.querySelector('span').textContent = allOpen ? 'Collapse all' : 'Expand all';
  expand.classList.toggle('collapse', allOpen);
}
for (const project of projects) project.addEventListener('toggle', updateExpandButton);
expand.addEventListener('click', () => {
  const open = !projects.every(project => project.open);
  for (const project of projects) project.open = open;
});
expand.hidden = false;

// Keep links to the individual case snapshots from the previous portfolio working.
function openLinkedProject() {
  const target = projects.find(project => '#' + project.id === location.hash);
  if (target) {
    target.open = true;
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
}
window.addEventListener('hashchange', openLinkedProject);
window.addEventListener('load', openLinkedProject);
openLinkedProject();

const desk = document.querySelector('.desk');
desk.addEventListener('keydown', event => {
  if (event.key === 'Escape' && desk.open) {
    desk.open = false;
    desk.querySelector('summary').focus({ preventScroll: true });
  }
});

const lenses = document.querySelector('.lenses');
const buttons = Array.from(lenses.querySelectorAll('button'));
function chooseLens(selected) {
  for (const button of buttons) {
    const active = button === selected;
    button.setAttribute('aria-pressed', String(active));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !active;
  }
}
for (const button of buttons) button.addEventListener('click', () => chooseLens(button));
chooseLens(buttons[0]);
lenses.hidden = false;
