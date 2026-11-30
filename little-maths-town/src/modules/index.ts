import type { StepInstance } from '../content/types';
import type { GameModule, ModuleHost } from './base';
import { ConnectModule } from './connect';
import { CountModule } from './count';
import { CountSidesModule } from './countSides';
import { CreateModule } from './create';
import { IdentifyModule } from './identify';
import { MatchModule } from './match';
import { PaintModule } from './paint';
import { TraceModule } from './trace';

export function createModule(host: ModuleHost, step: StepInstance): GameModule {
  switch (step.module) {
    case 'identify':
      return new IdentifyModule(host, step);
    case 'count':
      return new CountModule(host, step);
    case 'paint':
      return new PaintModule(host, step);
    case 'trace':
      return new TraceModule(host, step);
    case 'match':
      return new MatchModule(host, step);
    case 'connect':
      return new ConnectModule(host, step);
    case 'create':
      return new CreateModule(host, step);
    case 'countSides':
      return new CountSidesModule(host, step);
  }
}
