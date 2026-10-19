"use server"

import * as server from "@lib/ai-ui/server"
import type { Pending } from "@lib/ai-ui/contracts"

// Only browser actions are exported here. SSR loading is server-only and does
// not register an action that could bypass the exact-Origin mutation boundary.
export async function startChat(country: string) {
  return server.startChat(country)
}
export async function reloadChat(country: string) {
  return server.reloadChat(country)
}
export async function deleteChat(country: string) {
  return server.deleteChat(country)
}
export async function forgetUnavailableChat(country: string) {
  return server.forgetUnavailableChat(country)
}
export async function sendChat(country: string, value: Pending) {
  return server.sendChat(country, value)
}
export async function readSettings(country: string) {
  return server.readSettings(country)
}
export async function changeSettings(country: string, value: unknown) {
  return server.changeSettings(country, value)
}
