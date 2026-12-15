// B1 SDK
// Usage: const b1 = new B1(process.env.B1_API_KEY)
export class B1 {
  constructor(apiKey, base = "https://b1labsfun.my.id") {
    this.key = apiKey;
    this.base = base;
  }
  async call(action, body) {
    const response = await fetch(`${this.base}/api/v1/${action}`, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "x-api-key": this.key },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await response.json();
    if (!json.ok) throw new Error(json.error);
    return json.data;
  }
  agents() { return this.call("agents"); }
  route(input) { return this.call("route", { input }); }
  compute(kind, input) { return this.call("compute", { kind, input }); }
  balance() { return this.call("balance"); }
}
export default B1;
