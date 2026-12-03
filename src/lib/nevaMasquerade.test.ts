import { describe, expect, it } from 'vitest';
import { getNevaMasqueradeEmsError } from './nevaMasquerade';

describe('Neva Masquerade EMS colours and patterns', () => {
  it.each(['n', 'a', 'd', 'e', 'f', 'g'])('allows the listed base colour %s', (colour) => {
    expect(getNevaMasqueradeEmsError(`NEM ${colour} 33`)).toBeNull();
  });

  it('rejects base colours outside the supplied list', () => {
    expect(getNevaMasqueradeEmsError('NEM c 33')).toMatch('Grunnfargen');
    expect(getNevaMasqueradeEmsError('SIB n 33')).toMatch('må begynne med NEM');
  });

  it('allows black/blue solid, agouti, golden agouti and corin agouti', () => {
    expect(getNevaMasqueradeEmsError('NEM n 22 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM a y 11 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM n u 25 33')).toBeNull();
  });

  it('allows the listed white spotting codes and 21 with white', () => {
    expect(getNevaMasqueradeEmsError('NEM n 03 21 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM f 09 24 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM n 21 33')).toMatch('ikke tillatt');
  });

  it('allows red, cream and tortie solid/agouti and golden agouti', () => {
    expect(getNevaMasqueradeEmsError('NEM d 23 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM e y 12 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM g 25 33')).toBeNull();
  });

  it('allows tortie corin but not red or cream corin', () => {
    expect(getNevaMasqueradeEmsError('NEM f u 11 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM d u 11 33')).toMatch('ikke tillatt for rød eller krem');
    expect(getNevaMasqueradeEmsError('NEM e su 22 33')).toMatch('ikke tillatt for rød eller krem');
  });

  it('allows smoke without a pattern and silver with the listed tabby patterns', () => {
    expect(getNevaMasqueradeEmsError('NEM n s 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM as 22 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM g s 03 21 33')).toBeNull();
  });

  it('requires a tabby pattern for golden and corin varieties', () => {
    expect(getNevaMasqueradeEmsError('NEM n y 33')).toMatch('må ha en godkjent');
    expect(getNevaMasqueradeEmsError('NEM f u 33')).toMatch('må ha en godkjent');
  });

  it('rejects silver corin with white because the supplied list allows it only for SIB', () => {
    expect(getNevaMasqueradeEmsError('NEM n su 21 33')).toBeNull();
    expect(getNevaMasqueradeEmsError('NEM n su 03 21 33')).toMatch('kun SIB');
  });

  it('rejects unknown patterns and modifiers', () => {
    expect(getNevaMasqueradeEmsError('NEM n 31 33')).toMatch('ikke blant de tillatte');
    expect(getNevaMasqueradeEmsError('NEM n t 22 33')).toMatch('ikke blant de tillatte');
  });
});
