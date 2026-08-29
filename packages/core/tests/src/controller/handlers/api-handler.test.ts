import { ApiHandler } from '@src/controller/handlers/api.handler';

const makeRep = () => {
  const rep: any = {};
  rep.status = vi.fn(() => rep);
  rep.send = vi.fn(() => rep);
  return rep;
};

describe('ApiHandler', () => {
  it('dispatches to the handler for a supported method', async () => {
    const get = vi.fn(async (_req: any, rep: any) => {
      rep.send('ok');
    });
    const module = { default: { handlers: { get } } };
    const req: any = { method: 'GET' };
    const rep = makeRep();

    await new ApiHandler().handleRequest(module, 'routes/index', req, rep);

    expect(get).toHaveBeenCalledWith(req, rep);
    expect(rep.status).not.toHaveBeenCalled();
  });

  it('responds 405 for a method the module has no handler for', async () => {
    const get = vi.fn();
    const module = { default: { handlers: { get } } };
    const req: any = { method: 'POST' };
    const rep = makeRep();

    await new ApiHandler().handleRequest(module, 'routes/index', req, rep);

    expect(get).not.toHaveBeenCalled();
    expect(rep.status).toHaveBeenCalledWith(405);
    expect(rep.send).toHaveBeenCalledWith('Method POST not allowed');
  });
});
