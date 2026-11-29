export const animals = Object.freeze({
 bunny: '토끼',
 puppy: '강아지',
 cat: '고양이',
 panda: '레서판다'
});

export function animalId(id) {
 return typeof id === 'string' && Object.hasOwn(animals, id) ? id : 'bunny';
}

export function animalSprite(id, pose = 'neutral') {
 return '' + animalId(id) + '-' + pose + '.webp';
}
