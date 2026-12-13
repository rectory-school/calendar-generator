/** Minimal hash router so the app works from file:// */

export type Route =
  | { name: "list" }
  | { name: "view"; id: string }
  | { name: "edit"; id: string }
  | { name: "custom"; id: string }
  | { name: "copy"; id: string }
  | { name: "presets" };

function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const [first, id, action] = parts;

  if (first === "presets") return { name: "presets" };
  if (first === "calendar" && id) {
    if (action === "edit") return { name: "edit", id };
    if (action === "custom") return { name: "custom", id };
    if (action === "copy") return { name: "copy", id };
    return { name: "view", id };
  }
  return { name: "list" };
}

export function href(route: Route): string {
  switch (route.name) {
    case "list":
      return "#/";
    case "presets":
      return "#/presets";
    case "view":
      return `#/calendar/${encodeURIComponent(route.id)}`;
    case "edit":
      return `#/calendar/${encodeURIComponent(route.id)}/edit`;
    case "custom":
      return `#/calendar/${encodeURIComponent(route.id)}/custom`;
    case "copy":
      return `#/calendar/${encodeURIComponent(route.id)}/copy`;
  }
}

class Router {
  route = $state<Route>(parse(location.hash));

  constructor() {
    window.addEventListener("hashchange", () => {
      this.route = parse(location.hash);
      window.scrollTo(0, 0);
    });
  }

  go(route: Route): void {
    location.hash = href(route);
  }
}

export const router = new Router();
