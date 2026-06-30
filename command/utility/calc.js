// Trình tính toán biểu thức số học an toàn (cộng/trừ/nhân/chia/mũ/dấu ngoặc)
// KHÔNG dùng eval()/Function() để tránh thực thi mã tuỳ ý.

function tokenize(expr) {
  const tokens = [];
  let i = 0;
  while (i < expr.length) {
    const c = expr[i];
    if (/\s/.test(c)) {
      i++;
    } else if (/[0-9.]/.test(c)) {
      let num = c;
      i++;
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        num += expr[i];
        i++;
      }
      tokens.push({ type: "num", value: parseFloat(num) });
    } else if ("+-*/^()".includes(c)) {
      tokens.push({ type: "op", value: c });
      i++;
    } else {
      throw new Error(`Ký tự không hợp lệ: "${c}"`);
    }
  }
  return tokens;
}

// Parser dạng recursive descent, đảm bảo đúng thứ tự ưu tiên toán tử
function parse(tokens) {
  let pos = 0;

  function peek() {
    return tokens[pos];
  }
  function consume() {
    return tokens[pos++];
  }

  function parseExpr() {
    let left = parseTerm();
    while (peek() && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value;
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (peek() && (peek().value === "*" || peek().value === "/")) {
      const op = consume().value;
      const right = parseFactor();
      left = op === "*" ? left * right : left / right;
    }
    return left;
  }

  function parseFactor() {
    let left = parseUnary();
    while (peek() && peek().value === "^") {
      consume();
      const right = parseUnary();
      left = Math.pow(left, right);
    }
    return left;
  }

  function parseUnary() {
    if (peek() && peek().value === "-") {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const token = consume();
    if (!token) throw new Error("Biểu thức không hợp lệ");

    if (token.type === "num") return token.value;

    if (token.value === "(") {
      const value = parseExpr();
      if (!peek() || peek().value !== ")") throw new Error("Thiếu dấu ) ");
      consume();
      return value;
    }

    throw new Error("Biểu thức không hợp lệ");
  }

  const result = parseExpr();
  if (pos < tokens.length) throw new Error("Biểu thức không hợp lệ (dư ký tự)");
  return result;
}

export default {
  name: "calc",
  category: "Tiện ích",
  description: "Tính toán biểu thức: !calc <biểu thức> (vd: !calc (2+3)*4^2)",

  async execute(api, message, args) {
    const threadId = message.threadId;
    const type = message.type;
    const expr = args.join(" ");

    if (!expr) {
      return api.sendMessage("⚠️ Cú pháp: !calc <biểu thức> (vd: !calc (2+3)*4^2)", threadId, type);
    }

    try {
      const tokens = tokenize(expr);
      const result = parse(tokens);
      return api.sendMessage(`🧮 ${expr} = ${result}`, threadId, type);
    } catch (err) {
      return api.sendMessage(`❌ Lỗi: ${err.message}`, threadId, type);
    }
  }
};
