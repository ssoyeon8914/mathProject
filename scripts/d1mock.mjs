// Cloudflare D1 바인딩 흉내 (Node 내장 node:sqlite). 테스트·로컬 개발 서버용
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";

export function createD1(file = ":memory:", migration) {
  const sql = new DatabaseSync(file);
  if (migration) sql.exec(fs.readFileSync(migration, "utf8"));
  class Stmt {
    constructor(q, args = []) {
      this.sql = q;
      this.args = args.map((a) => (a === undefined ? null : a));
    }
    bind(...a) {
      return new Stmt(this.sql, a);
    }
    async first() {
      return sql.prepare(this.sql).get(...this.args) ?? null;
    }
    async all() {
      return { results: sql.prepare(this.sql).all(...this.args) };
    }
    async run() {
      return { meta: sql.prepare(this.sql).run(...this.args) };
    }
  }
  return {
    raw: sql,
    prepare: (q) => new Stmt(q),
    async batch(stmts) {
      sql.exec("BEGIN");
      try {
        const out = [];
        for (const s of stmts) out.push(/^\s*SELECT/i.test(s.sql) ? await s.all() : await s.run());
        sql.exec("COMMIT");
        return out;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
