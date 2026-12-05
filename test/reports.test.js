jest.mock("../database", () => ({
  db: {execute: jest.fn()},
  bcrypt: {compare: jest.fn().mockResolvedValue(true)}
}));
const request = require("supertest");
const {app} = require("../server");
const {db} = require("../database");
async function login(role) {
  const agent = request.agent(app);
  const email = "demo@example.test";
  db.execute.mockResolvedValueOnce([[{user_id: 1, role, email, password: "hash"}]]);
  await agent.post("/api/login").send({email,password:"password"}).expect(200);
  return agent;
}
beforeEach(() => db.execute.mockReset());
test("restricts report viewing, export and service edits", async () => {
  await request(app).get("/api/reports").expect(401);
  const user = await login("User");
  await user.get("/api/reports?format=csv").expect(403);
  await user.post("/api/services").send({}).expect(403);
  await user.put("/api/services/1").send({}).expect(403);
});
test("counts repeat visits separately and excludes unfinished waits", async () => {
  const admin = await login("Administrator");
  db.execute.mockResolvedValueOnce([[
    {visit:1,email:"sam@example.test",outcome:"served",wait:"4.00"},
    {visit:2,email:"sam@example.test",outcome:"served",wait:"6.00"},
    {visit:3,email:"ali@example.test",outcome:"left",wait:null},
    {visit:null,email:"jo@example.test",outcome:null,wait:null}
  ]]);
  const res = await admin.get("/api/reports").expect(200);
  expect(res.body).toMatchObject({visits:3,visitsServed:2,customersServed:1,averageWait:5});
  expect(res.body.rows).toHaveLength(4);
});
test("downloads escaped CSV and leaves unknown averages blank", async () => {
  const admin = await login("Administrator");
  db.execute.mockResolvedValueOnce([[{email:"j@example.test",name:'=A,"B"',visit:null}]]);
  const res = await admin.get("/api/reports?format=csv").expect(200);
  expect(res.headers["content-disposition"]).toContain("queuesmart-report.csv");
  expect(res.text).toContain('"0","0","0",""');
  expect(res.text).toContain(`"'=A,""B"""`);
});
test("returns a controlled report error", async () => {
  const admin = await login("Administrator");
  db.execute.mockRejectedValueOnce(new Error("database unavailable"));
  await admin.get("/api/reports").expect(500);
});
