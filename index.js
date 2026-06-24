var state = {
  current:  '0',
  previous: null,
  operator: null,
  justCalc: false,
  hasError: false
};

var OP_SYMBOL = { add: '+', sub: '\u2212', mul: '\u00d7', div: '\u00f7' };

var mainDisplay = document.getElementById('mainDisplay');
var exprLine    = document.getElementById('expr');
var liveResult  = document.getElementById('liveResult');

function formatNum(n) {
  if (!isFinite(n)) return 'Error';
  var s = parseFloat(n.toPrecision(10)).toString();
  var parts = s.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function compute(a, b, op) {
  var x = parseFloat(a), y = parseFloat(b);
  if (isNaN(x) || isNaN(y)) return NaN;
  if (op === 'add') return x + y;
  if (op === 'sub') return x - y;
  if (op === 'mul') return x * y;
  if (op === 'div') return y === 0 ? Infinity : x / y;
  return NaN;
}

function render() {
  mainDisplay.classList.remove('error', 'small', 'xsmall');
  liveResult.textContent = '';

  if (state.hasError) {
    mainDisplay.textContent = 'Error';
    mainDisplay.classList.add('error');
    exprLine.textContent = '';
    return;
  }

  var len = state.current.replace('-', '').replace('.', '').length;
  if (len > 12)     mainDisplay.classList.add('xsmall');
  else if (len > 8) mainDisplay.classList.add('small');

  mainDisplay.textContent = formatNum(parseFloat(state.current));

  if (state.operator && state.previous !== null) {
    exprLine.textContent = formatNum(parseFloat(state.previous)) + ' ' + OP_SYMBOL[state.operator];
  } else {
    exprLine.textContent = '';
  }

  if (state.operator && state.previous !== null && !state.justCalc) {
    var live = compute(state.previous, state.current, state.operator);
    if (isFinite(live) && !isNaN(live)) {
      liveResult.textContent = '= ' + formatNum(live);
    }
  }
}

function inputDigit(d) {
  if (state.hasError) return;
  if (state.justCalc) {
    state.current = d;
    state.justCalc = false;
  } else {
    if (state.current === '0') {
      state.current = d;
    } else {
      if (state.current.length < 15) state.current += d;
    }
  }
}

function inputDecimal() {
  if (state.hasError) return;
  if (state.justCalc) { state.current = '0.'; state.justCalc = false; return; }
  if (state.current.indexOf('.') === -1) state.current += '.';
}

function inputOperator(op) {
  if (state.hasError) return;
  state.justCalc = false;
  if (state.operator && state.previous !== null) {
    var result = compute(state.previous, state.current, state.operator);
    if (!isFinite(result) || isNaN(result)) { state.hasError = true; render(); return; }
    state.previous = String(result);
  } else {
    state.previous = state.current;
  }
  state.operator = op;
  state.current  = '0';   // reset display for second number input
}

function inputEquals() {
  if (state.hasError) return;
  if (!state.operator || state.previous === null) return;
  var result = compute(state.previous, state.current, state.operator);
  if (!isFinite(result) || isNaN(result)) { state.hasError = true; render(); return; }
  exprLine.textContent =
    formatNum(parseFloat(state.previous)) + ' ' +
    OP_SYMBOL[state.operator] + ' ' +
    formatNum(parseFloat(state.current)) + ' =';
  state.current  = String(result);
  state.previous = null;
  state.operator = null;
  state.justCalc = true;
  mainDisplay.classList.remove('pop');
  void mainDisplay.offsetWidth;
  mainDisplay.classList.add('pop');
}

function inputClear() {
  state.current  = '0';
  state.previous = null;
  state.operator = null;
  state.justCalc = false;
  state.hasError = false;
}

function inputSign() {
  if (state.hasError) return;
  var n = parseFloat(state.current);
  if (n === 0) return;
  state.current = String(n * -1);
  state.justCalc = false;
}

function inputPercent() {
  if (state.hasError) return;
  state.current = String(parseFloat(state.current) / 100);
  state.justCalc = false;
}

function inputDelete() {
  if (state.hasError || state.justCalc) { inputClear(); return; }
  if (state.current.length > 1) {
    state.current = state.current.slice(0, -1);
    if (state.current === '-') state.current = '0';
  } else {
    state.current = '0';
  }
}

function dispatch(action, value) {
  if (action === 'digit')   inputDigit(value);
  if (action === 'decimal') inputDecimal();
  if (action === 'op')      inputOperator(value);
  if (action === 'equals')  inputEquals();
  if (action === 'clear')   inputClear();
  if (action === 'sign')    inputSign();
  if (action === 'percent') inputPercent();
  if (action === 'delete')  inputDelete();
  render();
}

document.getElementById('keypad').addEventListener('click', function(e) {
  var btn = e.target.closest('button');
  if (!btn) return;
  dispatch(btn.dataset.action, btn.dataset.value || '');
});

var keyMap = {
  '0': ['digit','0'],  '1': ['digit','1'],  '2': ['digit','2'],
  '3': ['digit','3'],  '4': ['digit','4'],  '5': ['digit','5'],
  '6': ['digit','6'],  '7': ['digit','7'],  '8': ['digit','8'],
  '9': ['digit','9'],  '.': ['decimal',''], ',': ['decimal',''],
  '+': ['op','add'],   '-': ['op','sub'],   '*': ['op','mul'],  '/': ['op','div'],
  'Enter': ['equals',''], '=': ['equals',''],
  'Backspace': ['delete',''],
  'Delete': ['clear',''], 'Escape': ['clear',''],
  '%': ['percent','']
};

document.addEventListener('keydown', function(e) {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  var mapped = keyMap[e.key];
  if (!mapped) return;
  e.preventDefault();
  dispatch(mapped[0], mapped[1]);

  var action = mapped[0], value = mapped[1];
  var buttons = document.querySelectorAll('button');
  for (var i = 0; i < buttons.length; i++) {
    var b = buttons[i];
    var match = false;
    if (action === 'digit'   && b.dataset.action === 'digit'   && b.dataset.value === value) match = true;
    if (action === 'op'      && b.dataset.action === 'op'      && b.dataset.value === value) match = true;
    if (action === 'decimal' && b.dataset.action === 'decimal') match = true;
    if (action === 'equals'  && b.dataset.action === 'equals')  match = true;
    if (action === 'clear'   && b.dataset.action === 'clear')   match = true;
    if (action === 'delete'  && b.dataset.action === 'clear')   match = true;
    if (action === 'percent' && b.dataset.action === 'percent') match = true;
    if (match) {
      b.classList.add('pressed');
      setTimeout(function(btn){ return function(){ btn.classList.remove('pressed'); }; }(b), 120);
      break;
    }
  }
});
render();