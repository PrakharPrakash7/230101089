# Stage 1

## Priority inbox approach

Goal: show the top N unread notifications ordered by importance and recency.

### Weighting

- Placement: weight 3
- Result: weight 2
- Event: weight 1

Priority is the tuple (weight, timestamp). Higher weight wins; for equal weight, newer timestamp wins.

### Efficient top N maintenance

To handle continuous arrivals without sorting the entire list each time, keep a min-heap of size N:

- Each heap entry stores {weight, timestamp, notification}
- When a new notification arrives:
  - If heap size < N, push it
  - Else compare with the heap minimum (lowest priority)
  - Replace the min only if the new item has higher priority

This keeps memory at O(N) and each update at O(log N). To render, sort the heap descending by priority.

### Data flow

1. Fetch notifications from the protected API
2. Compute weight and timestamp per notification
3. Maintain top N using the bounded heap
4. Return the final list sorted by priority

### Logging integration

Every major step emits logs via the logging middleware:

- fetch start + response size
- ranking start + final count
- error paths on failed API calls

## Stage 1 deliverable

The implementation lives in the backend script and consumes the Notification API without storing data or generating UI.
