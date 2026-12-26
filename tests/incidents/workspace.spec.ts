import { test, expect, incident, publicActions } from './fixture';

test('public incidents omit investigation counts and account emails', () => {
  const detail = JSON.parse(JSON.stringify(incident(402, publicActions)));
  expect(detail.investigation).toBeUndefined();
  expect(detail.createdBy).toEqual({ id: 102, username: 'Yasmine' });
});
