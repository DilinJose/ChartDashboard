import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { graphAData } from '../../utils/data';

export interface GraphDataItem {
    id: string;
    startTime: string;
    endTime: string;
    productive: number;
    unproductive: number;
    neutral: number;
    apps: {
        productive: Array<{
            id: string;
            name: string;
            startTime: string;
            endTime: string;
            category: string;
        }>;
        unproductive: Array<{
            id: string;
            name: string;
            startTime: string;
            endTime: string;
            category: string;
        }>;
        neutral: Array<{
            id: string;
            name: string;
            startTime: string;
            endTime: string;
            category: string;
        }>;
    };
}

interface GraphDataState {
    data: GraphDataItem[];
}

const initialState: GraphDataState = {
    data: graphAData,
};

export const graphDataSlice = createSlice({
    name: 'graphData',
    initialState,
    reducers: {
        addIdleTime: (
            state,
            action: PayloadAction<{
                startTime: string;
                endTime: string;
                description?: string;
                productivity?: string;
            }>
        ) => {
            const { startTime, endTime, productivity } = action.payload;
            const start = new Date(startTime);
            const end = new Date(endTime);
            const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);

            let productive = 0;
            let unproductive = 0;
            let neutral = 0;

            if (productivity === 'productive') {
                productive = durationMinutes;
            } else if (productivity === 'unproductive') {
                unproductive = durationMinutes;
            } else if (productivity === 'neutral') {
                neutral = durationMinutes;
            }

            const id = `idle-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

            const newEntry: GraphDataItem = {
                id,
                startTime,
                endTime,
                productive,
                unproductive,
                neutral,
                apps: {
                    productive: [],
                    unproductive: [],
                    neutral: [],
                },
            };
            state.data.push(newEntry);
            state.data.sort((a, b) =>
                new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
            );
        },
        updateIdleTime: (
            state,
            action: PayloadAction<{
                id: string;
                startTime: string;
                endTime: string;
                description?: string;
                productivity?: string;
            }>
        ) => {
            const { id, startTime, endTime, productivity } = action.payload;
            const index = state.data.findIndex(item => item.id === id);

            if (index !== -1) {
                const start = new Date(startTime);
                const end = new Date(endTime);
                const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
                let productive = 0;
                let unproductive = 0;
                let neutral = 0;

                if (productivity === 'productive') {
                    productive = durationMinutes;
                } else if (productivity === 'unproductive') {
                    unproductive = durationMinutes;
                } else if (productivity === 'neutral') {
                    neutral = durationMinutes;
                }
                state.data[index] = {
                    ...state.data[index],
                    startTime,
                    endTime,
                    productive,
                    unproductive,
                    neutral,
                };
                state.data.sort((a, b) =>
                    new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
                );
            }
        },
    },
});

export const { addIdleTime, updateIdleTime } = graphDataSlice.actions;
export default graphDataSlice.reducer;

