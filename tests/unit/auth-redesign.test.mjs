import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const path = name => new URL("../../src/features/auth/pages/"+name+".jsx", import.meta.url);
test("authentication screens share the responsive shell without replacing their auth handlers", async()=>{
  const [login,signup,reset]=await Promise.all(["LoginPage","SignupPage","ResetPasswordPage"].map(n=>readFile(path(n),"utf8")));
  assert.match(login,/<AuthShell variant="login"/);
  assert.match(login,/onSubmit=\{handleSubmit\}/);
  assert.match(login,/await signIn\(email\.trim\(\)\.toLowerCase\(\), password\)/);
  assert.match(login,/signInWithOAuth/);
  assert.match(signup,/<AuthShell variant="signup"/);
  assert.match(signup,/onSubmit=\{handleSignup\}/);
  assert.match(signup,/signInWithOAuth/);
  assert.match(signup,/submit_business_registration/);
  assert.match(signup,/await resendSignupConfirmation\(email\)/);
  assert.match(reset,/<AuthShell variant="reset"/);
  assert.match(reset,/authService\.requestPasswordReset\(email\)/);
  assert.match(reset,/authService\.updatePassword\(password\)/);
  assert.match(reset,/password !== confirmPassword/);
});
test("eight catalogs include newly visible auth and recovery labels",async()=>{
  for(const lang of ["en","hi","hinglish","bn","mr","ta","te","gu"]){
    const catalog=JSON.parse(await readFile(new URL("../../src/i18n/locales/"+lang+".json",import.meta.url),"utf8"));
    for(const key of ["Account recovery","Water Delivery Software","Email verification","Terms of Service","Back to sign in","Awaiting admin approval"])assert.ok(catalog[key],lang+" "+key);
  }
});
