import test from "node:test";
import assert from "node:assert/strict";
import { createAuthCallbackTracker, getSessionIdentity } from "../../src/lib/supabase/authCallbackState.js";
import { beginGoogleSignupIntent, consumeGoogleSignupIntent } from "../../src/features/auth/services/googleSignupIntent.js";
import fs from "node:fs";

function session(userId="user",sessionId="session") {
  return {user:{id:userId},access_token:"header."+Buffer.from(JSON.stringify({session_id:sessionId})).toString("base64url")+".signature"};
}
function fixture(path) {
  let href = "https://example.com" + path;
  const tracker=createAuthCallbackTracker(href,()=>href);
  return {tracker,href:(path)=>href="https://example.com"+path};
}
test("valid recovery opens only after actual matching PKCE event and code removal",async()=>{
  const {tracker,href}=fixture("/reset-password?code=one-time");
  tracker.observe("PASSWORD_RECOVERY",session());
  href("/reset-password");
  tracker.observe("INITIAL_SESSION",session());
  assert.deepEqual(await tracker.wait("recovery"),{kind:"recovery",userId:"user",sessionId:"session"});
  assert.equal(await tracker.wait("confirmation"),null);
  tracker.observe("SIGNED_IN",session("user","new-session"));
  assert.equal(await tracker.wait("recovery"),null);
});
test("ordinary signed-in session cannot open recovery",async()=>{
  const {tracker}=fixture("/reset-password");
  tracker.observe("INITIAL_SESSION",session());
  assert.equal(await tracker.wait("recovery"),null);
});
test("expired/reused/cross-browser callback and direct confirmation cannot authorize old session",async()=>{
  for(const path of ["/reset-password?code=expired","/auth/confirmed?code=invalid","/auth/confirmed","/reset-password?error_code=otp_expired","/signup?google_signup=1&signup_intent=forged"]){
    const {tracker}=fixture(path);
    tracker.observe("SIGNED_IN",session()); // unrelated session from storage
    tracker.observe("INITIAL_SESSION",session());
    const kind=path.startsWith("/signup")?"google-signup":path.startsWith("/auth")?"confirmation":"recovery";
    assert.equal(await tracker.wait(kind),null);
  }
});
test("same-session refresh stays valid, logout consumes the proof",async()=>{
  const {tracker,href}=fixture("/reset-password?code=one-time");
  tracker.observe("PASSWORD_RECOVERY",session());
  href("/reset-password");tracker.observe("INITIAL_SESSION",session());
  tracker.observe("TOKEN_REFRESHED",session());
  assert.equal((await tracker.wait("recovery")).userId,"user");
  tracker.consume("recovery");assert.equal(await tracker.wait("recovery"),null);
});
test("valid confirmation and Google sign-up require a successful callback",async()=>{
  for(const [path,clean,kind] of [["/auth/confirmed?code=ok","/auth/confirmed","confirmation"],["/signup?google_signup=1&signup_intent=nonce&code=ok","/signup?google_signup=1&signup_intent=nonce","google-signup"]]){
    const {tracker,href}=fixture(path);
    tracker.observe("SIGNED_IN",session());href(clean);tracker.observe("INITIAL_SESSION",session());
    assert.equal((await tracker.wait(kind)).kind,kind);
    tracker.observe("SIGNED_OUT",null);assert.equal(await tracker.wait(kind),null);
  }
});
test("invalid or mismatched session ID fails closed",async()=>{
  assert.equal(getSessionIdentity({user:{id:"user"},access_token:"not-a-jwt"}),null);
  const {tracker,href}=fixture("/reset-password?code=ok");
  tracker.observe("PASSWORD_RECOVERY",session("user","other"));
  href("/reset-password");tracker.observe("INITIAL_SESSION",session());
  assert.equal(await tracker.wait("recovery"),null);
});
test("Google signup intent is one-time, tab-local, consent-bound, and expires",()=>{
  const items=new Map();
  const storage={getItem:k=>items.get(k),setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)};
  assert.throws(()=>beginGoogleSignupIntent(storage,"A Business",false,1000,"x"));
  beginGoogleSignupIntent(storage,"A Business",true,1000,"actual");
  assert.equal(consumeGoogleSignupIntent(storage,"forged",1001),null);
  assert.deepEqual(consumeGoogleSignupIntent(storage,"actual",1001),{businessName:"A Business"});
  assert.equal(consumeGoogleSignupIntent(storage,"actual",1001),null);
  beginGoogleSignupIntent(storage,"A Business",true,1000,"late");
  assert.equal(consumeGoogleSignupIntent(storage,"late",1000+15*60*1000+1),null);
});
test("both missing routes and explicit consent guards are wired",()=>{
  const router=fs.readFileSync("src/app/router.jsx","utf8");
  const signup=fs.readFileSync("src/features/auth/pages/SignupPage.jsx","utf8");
  const reset=fs.readFileSync("src/features/auth/pages/ResetPasswordPage.jsx","utf8");
  assert.match(router,/path="\/auth\/confirmed"[\s\S]*AuthConfirmedPage confirmation/);
  assert.match(router,/path="\/registration-pending"/);
  assert.equal((signup.match(/if \(!acceptedTerms\)/g)||[]).length,2);
  assert.match(signup,/consumeGoogleSignupIntent/);
  assert.doesNotMatch(reset,/Already opened the reset link/);
});
