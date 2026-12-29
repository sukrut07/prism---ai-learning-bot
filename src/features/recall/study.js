export const starter = {
  id: 'optics', title: 'Optics & light (demo)',
  cards: [
    ['Refraction', 'The change in direction of light as it crosses between materials at an angle because its speed changes.'],
    ['Dispersion', 'The separation of light into colours because different wavelengths refract by different amounts.'],
    ['Wavelength', 'The distance between consecutive matching points on a wave, such as two crests.'],
    ['Reflection', 'The return of light into its original medium after it strikes a surface.']
  ]
};

export function priority(card, ratings) {
  return {again:0, learned:2}[ratings[card]] ?? 1;
}

export function parseNotes(text) {
  return text.trim().split('\n').filter(line=>line.trim()).map(line=>{
    const split=line.indexOf(':');
    if(split<1 || !line.slice(split+1).trim()) throw new Error('Give each line a term and a definition separated by a colon.');
    return [line.slice(0,split).trim(),line.slice(split+1).trim()];
  });
}
