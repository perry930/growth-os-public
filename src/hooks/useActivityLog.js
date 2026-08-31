import { useCallback } from 'react';
import { useData } from '../context/DataContext';
import { ACTIVITY_TYPES } from '../utils/constants';

/**
 * Wraps dispatch to auto-log every key action.
 * Usage: const log = useActivityLog();
 *        log('task_complete', '完成腾讯投递', { taskId: '...' });
 */
export function useActivityLog() {
  const { dispatch } = useData();

  const log = useCallback((type, title, meta = {}) => {
    const activityType = ACTIVITY_TYPES[type];
    if (!activityType) {
      console.warn('Unknown activity type:', type);
      return;
    }
    dispatch({
      type: 'ADD_ACTIVITY',
      payload: {
        type,
        title,
        module: activityType.module,
        createdAt: new Date().toISOString(),
        meta,
      },
    });
  }, [dispatch]);

  return log;
}
