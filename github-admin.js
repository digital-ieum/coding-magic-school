/* GitHub Pages 교사용 저장소 연결. 토큰은 메모리에만 보관한다. */
(() => {
  "use strict";
  const owner = "digital-ieum";
  const publicRepo = "coding-magic-school";
  const privateRepo = "coding-magic-school-admin";
  const api = "https://api.github.com";

  const encode = (value) => {
    const bytes = new TextEncoder().encode(JSON.stringify(value, null, 2) + "\n");
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  };
  const decode = (content) => {
    const binary = atob(content.replace(/\s/g, ""));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
  };

  class GitHubDB {
    #token;
    constructor(token) { this.#token = token; }
    async request(method, endpoint, body) {
      const response = await fetch(api + endpoint, {
        method,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + this.#token,
          ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        cache: "no-store"
      });
      if (response.status === 404 && method === "GET") return null;
      if (!response.ok) throw new Error("GitHub 요청 실패 (" + response.status + ")");
      return response.json();
    }
    async file(repo, name) {
      const result = await this.request("GET", `/repos/${owner}/${repo}/contents/${name}`);
      if (!result) return null;
      if (Array.isArray(result) || result.type !== "file") throw new Error("파일 형식을 확인해 주세요.");
      return { sha: result.sha, value: decode(result.content) };
    }
    async put(repo, name, value, message) {
      const prior = await this.file(repo, name);
      return this.request("PUT", `/repos/${owner}/${repo}/contents/${name}`, {
        message, content: encode(value), ...(prior ? { sha: prior.sha } : {})
      });
    }
    async verify() {
      const repo = await this.request("GET", `/repos/${owner}/${privateRepo}`);
      if (!repo) throw new Error("교사용 비공개 저장소에 접근할 수 없어요.");
      if (repo.private !== true) throw new Error("교사용 저장소가 비공개인지 확인해 주세요.");
    }
    doc(path) {
      const name = path + ".json";
      return {
        get: async () => {
          const file = await this.file(privateRepo, name);
          return { exists: !!file, data: () => file && file.value };
        },
        set: (value) => this.put(privateRepo, name, value, "교사용 자료 저장: " + path)
      };
    }
    collection(path) {
      return {
        get: async () => {
          const entries = await this.request("GET", `/repos/${owner}/${privateRepo}/contents/${path}`);
          if (!entries) return { docs: [] };
          if (!Array.isArray(entries)) throw new Error("교사용 자료 목록을 읽을 수 없어요.");
          const noteNames = entries.filter((e) => e.type === "file" && /^notes-[jet]\.json$/.test(e.name));
          const groups = await Promise.all(noteNames.map(async (entry) => {
            const file = await this.file(privateRepo, path + "/" + entry.name);
            return Object.entries(file.value).map(([id, value]) => ({ id: "note-" + id, data: () => value }));
          }));
          const docs = groups.flat();
          return { docs };
        }
      };
    }
    async publish(draft, hash) {
      const published = JSON.parse(JSON.stringify(draft));
      for (const venue of published.venues) {
        for (const session of venue.sessions) {
          if (session.spell) {
            session.spellHash = await hash(session.spell);
            if (!session.spellHash) throw new Error("이 브라우저에서 주문을 확인할 수 없어요.");
          }
          delete session.spell;if(session.blocks)session.blocks=session.blocks.map(e=>{if(typeof e==='string')return e;const clean={...e};delete clean.guide;return clean;});
        }
      }
      await this.put(publicRepo, "data/curriculum.json", published, "학생용 차시 구성 게시");
      return published;
    }
  }

  window.GitHubAdmin = {
    async connect(token) {
      if (!token || !token.trim()) throw new Error("GitHub 토큰을 입력해 주세요.");
      const db = new GitHubDB(token.trim());
      await db.verify();
      return db;
    }
  };
})();
