import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Autofocus } from './autofocus';

@Component({
  imports: [Autofocus],
  template: `
    <input id="first" />
    <input id="second" crmAutofocus />
  `,
})
class Host {}

describe('Autofocus', () => {
  it('focuses its host element once rendered', async () => {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement); // focus() only works on elements attached to the document

    await fixture.whenStable();

    expect(document.activeElement?.id).toBe('second');
    fixture.nativeElement.remove();
  });
});
