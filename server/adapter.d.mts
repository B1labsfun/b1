export type NodeStyleHandler = (req: any, res: any) => unknown;

export function resolveRoute(
  segments: string[] | string,
): { handler: string; params: Record<string, string> } | null;

export function createApiHandler(
  handlers: Record<string, NodeStyleHandler>,
): (request: Request, segments?: string[]) => Promise<Response>;
