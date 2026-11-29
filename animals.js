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

// 깃발 자세 그림마다 몸통 위치가 조금씩 달라서, 가만히 선 자세에 맞추는 가로 보정값(그림 너비의 %).
const poseOffsets = {bunny: {blue: 1.4, white: 0.4}, cat: {blue: -3, white: -3.7}, panda: {white: -0.3}};
export function poseShift(id, pose) {
 return poseOffsets[animalId(id)]?.[pose] || 0;
}
