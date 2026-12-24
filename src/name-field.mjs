// Keep names in any script, including compound names, initials and accents.
export function nameIsValid(value){
 return typeof value==='string' && value.length<=70 && /\p{L}/u.test(value) && !/\p{N}/u.test(value);
}

export function mountNameField(input){
 const stripNumbers=text=>text.replace(/\p{N}/gu,'');
 function clean(event){
  if(event?.isComposing)return;
  const raw=input.value;
  if(!/\p{N}/u.test(raw))return;
  const {selectionStart:start,selectionEnd:end,selectionDirection}=input;
  const filtered=stripNumbers(raw);
  // Pasting a phone number should not leave just its punctuation.
  input.value=/\p{L}/u.test(filtered)?filtered:'';
  if(start!==null&&input.value){
   input.setSelectionRange(stripNumbers(raw.slice(0,start)).length,stripNumbers(raw.slice(0,end)).length,selectionDirection);
  }
 }
 input.addEventListener('beforeinput',event=>{
  if(!event.isComposing&&event.data&&/^\p{N}+$/u.test(event.data))event.preventDefault();
 });
 input.addEventListener('input',clean);
 input.addEventListener('change',clean);
 input.addEventListener('compositionend',clean);
 clean();
}
