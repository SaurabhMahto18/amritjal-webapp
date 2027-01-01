import { supabase } from "../../../lib/supabase/client.js";
import { readCompletePages } from "../../deliveries/services/readCompletePages.js";

const fields = "id,business_id,name,phone,security_deposit,archived,status";

export function parseDeposit(value) {
  const raw = String(value ?? "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) throw new Error("Enter a non-negative amount with up to two decimal places.");
  const amount = Number(raw);
  if (!Number.isSafeInteger(Math.round(amount * 100))) throw new Error("Deposit amount is too large.");
  return amount;
}
export function isArchivedDeposit(row) {
  return row?.archived === true || String(row?.status || "").toLowerCase() === "archived";
}
export function summarizeDeposits(rows) {
  return rows.reduce((result,row)=>{
    const amount = Number(row.security_deposit ?? 0);
    if (!Number.isFinite(amount) || amount < 0) throw new Error("A stored deposit has an invalid amount. Check the customer record.");
    if (amount > 0) {
      result.totalPaise += Math.round(amount * 100);
      result.heldCount++;
      if (isArchivedDeposit(row)) result.archivedPaise += Math.round(amount * 100);
    }
    return result;
  },{totalPaise:0,heldCount:0,archivedPaise:0});
}
async function ownerBusiness(client) {
  const {data:{user}={},error:authError}=await client.auth.getUser();
  if(authError)throw authError;
  if(!user?.id)throw new Error("Please sign in to view security deposits.");
  const {data,error}=await client.from("businesses").select("id,name").eq("owner_id",user.id).maybeSingle();
  if(error)throw error;
  if(!data?.id)throw new Error("No business is linked to this account.");
  return data;
}
export async function listSecurityDeposits(client=supabase) {
  const business=await ownerBusiness(client);
  const rows=await readCompletePages(options=>client.from("customers").select(fields,options).eq("business_id",business.id).order("id"));
  summarizeDeposits(rows);
  return {business,rows};
}
export async function saveSecurityDeposit(row, amount, client=supabase) {
  if(!row?.id || !row.business_id)throw new Error("Customer record unavailable.");
  if(isArchivedDeposit(row))throw new Error("Archived customers cannot be updated.");
  const next=parseDeposit(amount);
  const business=await ownerBusiness(client);
  if(business.id!==row.business_id)throw new Error("Customer belongs to a different workspace.");
  let query=client.from("customers").update({security_deposit:next}).eq("id",row.id).eq("business_id",business.id);
  query=row.archived==null?query.is("archived",null):query.eq("archived",false);
  query=row.status==null?query.is("status",null):query.eq("status",row.status);
  // Compare the old balance to prevent quietly overwriting another edit.
  query=row.security_deposit==null?query.is("security_deposit",null):query.eq("security_deposit",row.security_deposit);
  const {data,error}=await query.select(fields).maybeSingle();
  if(error)throw error;
  if(!data)throw new Error("The customer record changed or cannot be updated. Reload before editing.");
  return data;
}