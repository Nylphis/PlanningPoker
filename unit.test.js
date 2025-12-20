import { UnitTestingGame } from './PlanningPokerGame.js';

test('testing creating a game', () => {expect(UnitTestingGame.createGame()).toBe(0);});
test('testing adding players', () => {expect(UnitTestingGame.addPlayers()).toBe(3);});
test('testing removing players', () => {expect(UnitTestingGame.removePlayers()).toBe(2);});
test('testing a successful unanimity vote', () => {expect(UnitTestingGame.successUnanimityVote()).toBe("RESULT");});
test('testing an unsuccessful unanimity vote', () => {expect(UnitTestingGame.faillureUnanimityVote()).toBe("RETRY");});
test('testing a coffee break vote', () => {expect(UnitTestingGame.coffeBreak()).toBe("COFFEE");});
test('testing a successful average vote, with a correct averaged result', () => {expect(UnitTestingGame.successAverageVoteResult()).toBe("20");});