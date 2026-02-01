const canvas = document.getElementById('canvas');
const codePanel = document.getElementById('codePanel');
const codeOut = document.getElementById('code');
const wires = document.getElementById('wires');
const warning = document.getElementById('warning');

let ledPin = 10;
let btnPin = 2;
let simulationInterval = null;

function updatePins() {
  const ledSel = document.getElementById('ledPin');
  const btnSel = document.getElementById('btnPin');
  if (!ledSel || !btnSel) return;

  ledSel.innerHTML = '';
  btnSel.innerHTML = '';

  for (let p = 2; p <= 13; p++) {
    const o1 = new Option(p, p);
    if (p === btnPin) o1.disabled = true;
    if (p === ledPin) o1.selected = true;
    ledSel.add(o1);

    const o2 = new Option(p, p);
    if (p === ledPin) o2.disabled = true;
    if (p === btnPin) o2.selected = true;
    btnSel.add(o2);
  }

  warning.classList.toggle('hidden', ledPin !== btnPin);
}

function genCode() {
  if (!codeOut) return;
  codeOut.textContent = `// Auto-generated Arduino Code
const int BTN = ${btnPin};
const int LED = ${ledPin};

void setup() {
  pinMode(BTN, INPUT_PULLUP);
  pinMode(LED, OUTPUT);
  digitalWrite(LED, LOW);
}

void loop() {
  digitalWrite(LED, digitalRead(BTN) == LOW ? HIGH : LOW);
  delay(10);
}`;
}

function drawWires() {
  if (!wires || !canvas) return;
  wires.innerHTML = '';

  const ardu = canvas.querySelector('wokwi-arduino-uno');
  if (!ardu) return;

  // IMPORTANT: Relative to canvas container - this fixes full canvas wires
  const canvasRect = canvas.getBoundingClientRect();

  const arduRect = ardu.getBoundingClientRect();
  const px = arduRect.left - canvasRect.left + arduRect.width * 0.85;
  const pyBase = arduRect.top - canvasRect.top + arduRect.height / 2;

  const led = canvas.querySelector('wokwi-led');
  if (led) {
    const ledRect = led.getBoundingClientRect();
    const x1 = ledRect.left - canvasRect.left + ledRect.width / 2;
    const y1 = ledRect.top - canvasRect.top + ledRect.height / 2;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", px);
    line.setAttribute("y2", pyBase - 220);
    line.setAttribute("stroke", "#ff4d4d");
    line.setAttribute("stroke-width", "6");
    wires.appendChild(line);
  }

  const btn = canvas.querySelector('wokwi-pushbutton');
  if (btn) {
    const btnRect = btn.getBoundingClientRect();
    const x1 = btnRect.left - canvasRect.left + btnRect.width / 2;
    const y1 = btnRect.top - canvasRect.top + btnRect.height / 2;
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", x1);
    line.setAttribute("y1", y1);
    line.setAttribute("x2", px);
    line.setAttribute("y2", pyBase + 220);
    line.setAttribute("stroke", "#4dff4d");
    line.setAttribute("stroke-width", "6");
    wires.appendChild(line);
  }
}

function onPinChange() {
  updatePins();
  genCode();
  drawWires();
}

// Events
document.getElementById('ledPin').onchange = e => { ledPin = +e.target.value; onPinChange(); };
document.getElementById('btnPin').onchange = e => { btnPin = +e.target.value; onPinChange(); };

document.getElementById('layoutBtn').onclick = () => codePanel.classList.add('hidden');

document.getElementById('codeBtn').onclick = () => {
  codePanel.classList.toggle('hidden');
  if (!codePanel.classList.contains('hidden')) {
    genCode();
  }
};

// Simulation
document.getElementById('startBtn').onclick = () => {
  const led = canvas.querySelector('wokwi-led');
  const btn = canvas.querySelector('wokwi-pushbutton');
  if (!led || !btn) return alert('Add LED and Button first!');

  alert('Simulation started! Press/hold the button – LED will glow brighter.');

  simulationInterval = setInterval(() => {
    const isPressed = btn.getAttribute('pressed') === 'true';
    led.setAttribute('brightness', isPressed ? '1' : '0.3');
  }, 50);
};

document.getElementById('stopBtn').onclick = () => {
  if (simulationInterval) clearInterval(simulationInterval);
  const led = canvas.querySelector('wokwi-led');
  if (led) led.setAttribute('brightness', '0.3');
  alert('Simulation stopped!');
};

// Drag & Drop
canvas.ondragover = e => e.preventDefault();

canvas.ondrop = e => {
  e.preventDefault();
  const tag = e.dataTransfer.getData('text/plain');
  if (!tag) return;

  if (tag.includes('ARDUINO-UNO') && canvas.querySelector('wokwi-arduino-uno')) return alert('Only one Arduino Uno allowed!');
  if (tag.includes('LED') && canvas.querySelector('wokwi-led')) return alert('Only one LED allowed!');
  if (tag.includes('PUSHBUTTON') && canvas.querySelector('wokwi-pushbutton')) return alert('Only one Push Button allowed!');

  const el = document.createElement(tag.toLowerCase());
  if (tag.includes('LED')) el.setAttribute('color', 'red');
  if (tag.includes('PUSHBUTTON')) el.setAttribute('color', 'green');

  el.style.position = 'absolute';
  el.style.left = (e.offsetX - 50) + 'px';
  el.style.top = (e.offsetY - 50) + 'px';

  canvas.appendChild(el);
  makeDraggable(el);

  setTimeout(() => {
    drawWires();
    genCode();
  }, 1500);
};

document.querySelectorAll('.item').forEach(item => {
  item.ondragstart = e => {
    e.dataTransfer.setData('text/plain', item.tagName);
  };
});

function makeDraggable(el) {
  let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
  el.onmousedown = dragMouseDown;

  function dragMouseDown(e) {
    e.preventDefault();
    pos3 = e.clientX;
    pos4 = e.clientY;
    document.onmouseup = closeDragElement;
    document.onmousemove = elementDrag;
  }

  function elementDrag(e) {
    e.preventDefault();
    pos1 = pos3 - e.clientX;
    pos2 = pos4 - e.clientY;
    pos3 = e.clientX;
    pos4 = e.clientY;
    el.style.top = (el.offsetTop - pos2) + "px";
    el.style.left = (el.offsetLeft - pos1) + "px";
    drawWires();
  }

  function closeDragElement() {
    document.onmouseup = null;
    document.onmousemove = null;
  }
}

// Initial
updatePins();
genCode();
codePanel.classList.add('hidden');
setTimeout(drawWires, 3000);