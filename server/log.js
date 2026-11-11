// Wpis w konsoli serwera z godziną.
const stamp = () => `[${new Date().toLocaleTimeString()}]`;

function log(msg) {
  console.log(`${stamp()} ${msg}`);
}

module.exports = { log };
