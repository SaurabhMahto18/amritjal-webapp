import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");
test("startup is a real pending render, with a reduced-motion branded loader",()=>{
 const html=read("index.html"),main=read("src/main.jsx"),css=read("src/components/common/loading-state.css");
 assert.ok(html.includes('id="root"><div id="jv-startup" role="status"'));
 assert.ok(html.includes("jalvyapar-icon.svg"));
 assert.ok(html.includes("prefers-reduced-motion"));
 assert.ok(!html.includes("setTimeout("));
 assert.ok(main.includes('createRoot(document.getElementById("root")).render'));
 assert.ok(css.includes("prefers-reduced-motion"));
 assert.ok(css.includes('html[data-theme="dark"]'));
});
test("route and auth checking states reuse branded loading without bypassing locks",()=>{
 assert.ok(read("src/app/router.jsx").includes("<Suspense fallback={<RouteLoading />}>"));
 assert.ok(read("src/features/auth/components/ProtectedRoute.jsx").includes("if (loading)"));
 assert.ok(read("src/features/admin/components/ProtectedAdminRoute.jsx").includes('if (status === "checking") return <LoadingState'));
 assert.ok(read("src/features/subscription/services/FeatureAccessBoundary.jsx").includes("if(state.loading)return <LoadingState"));
});
