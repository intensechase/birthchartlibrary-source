// What a reader types before the page wakes up. The page arrives finished, then React takes over a moment later (2 to 3 seconds
// on a slow phone) and sets every box back to its starting value: empty. The script notes early typing; once React is in charge
// it is put back the way a keystroke would be, so the form knows about it too. In memory only, and forgotten right after.
type Box = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
type Early = { boxes: Map<Box, string>; stop: () => void }

export const EARLY_TYPING_SCRIPT = `(function(){var m=new Map(),f=function(e){var t=e.target;if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)&&!/^(checkbox|radio|file|hidden)$/.test(t.type))m.set(t,t.value)};
addEventListener('input',f,true);window.__early={boxes:m,stop:function(){removeEventListener('input',f,true)}}})();`

/** Call once, after the first render. */
export function putBackEarlyTyping() {
  const w = window as { __early?: Early }
  const early = w.__early
  if (!early) return
  delete w.__early
  early.stop()
  for (const [box, typed] of early.boxes) {
    if (!box.isConnected || !typed) continue
    box.value = '' // so React sees a change even when the text is still showing
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(box), 'value')?.set?.call(box, typed)
    box.dispatchEvent(new Event(box.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
  }
}
