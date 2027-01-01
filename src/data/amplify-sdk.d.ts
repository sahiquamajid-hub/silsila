// Local stub until AWS activation installs the real Amplify Gen 3 client SDK
// (aws amplifygen3 local backend add). Cloud client code typechecks against
// this shape; runtime local mode uses the mock client and never imports it.
declare module "@aws-amplifygen3/backend-client-js" {
  export function createClient(url: string, publishableKey: string): {
    rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error?: unknown }>;
  };
}
