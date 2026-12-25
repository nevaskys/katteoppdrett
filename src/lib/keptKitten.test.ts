import { toast } from 'sonner';
import { announceKittenSave } from './keptKitten';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), warning: vi.fn() } }));

it('does not confirm a kept kitten that is not under Mine katter', () => {
  announceKittenSave(null, 'Status er lagret', false);
  expect(toast.success).not.toHaveBeenCalled();
  expect(toast.warning).toHaveBeenCalled();
});
