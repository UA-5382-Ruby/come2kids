export async function fetchHealth(): Promise<boolean> {
  const response = await fetch('/up')

  return response.ok
}
