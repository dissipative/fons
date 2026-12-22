.PHONY: check lint test coverage
check: lint test
lint:
	npm run format:check
	npm run lint
	npm run typecheck
test:
	npm run test:coverage
coverage: test
