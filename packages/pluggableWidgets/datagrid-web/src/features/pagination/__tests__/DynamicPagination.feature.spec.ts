import { computed, observable, runInAction } from "mobx";
import { DynamicPaginationFeature } from "../DynamicPagination.feature";
import { PaginationConfig } from "../pagination.config";
import { EditableValueBuilder } from "@mendix/widget-plugin-test-utils";
import { DerivedPropsGate } from "@mendix/widget-plugin-mobx-kit/main";
import { GridPageControl } from "../GridPageControl";
import { Big } from "big.js";

// helper to create a simple computed atom along with a setter
function boxAtom(initial: number): { atom: any; set: (v: number) => void } {
    const box = observable.box(initial);
    return {
        atom: computed(() => box.get()),
        set: (v: number) => box.set(v)
    };
}

describe("DynamicPaginationFeature sync", () => {
    let config: PaginationConfig;
    let service: jest.Mocked<GridPageControl>;
    let gate: DerivedPropsGate<any>;
    let atoms: {
        dynamicPage: ReturnType<typeof boxAtom>;
        dynamicPageSize: ReturnType<typeof boxAtom>;
        totalCount: ReturnType<typeof boxAtom>;
        currentPage: ReturnType<typeof boxAtom>;
        pageSize: ReturnType<typeof boxAtom>;
        limit: ReturnType<typeof boxAtom>;
    };
    // editable values used in outbound test
    let dp: any;
    let dps: any;
    let tc: any;
    let lr: any;
    let dispose: () => void;

    beforeEach(() => {
        jest.useFakeTimers();
        config = {
            pagination: "buttons",
            showPagingButtons: "always",
            showNumberOfRows: false,
            constPageSize: 10,
            isLimitBased: false,
            dynamicPageSizeEnabled: true,
            dynamicPageEnabled: true,
            customPaginationEnabled: false,
            pagingPosition: "bottom",
            requestTotalCount: true,
            paginationKind: "buttons.always"
        };
        service = {
            setPage: jest.fn(),
            setPageSize: jest.fn(),
            setTotalCount: jest.fn()
        } as any;
        gate = { props: {} } as any;

        // create editable values for outbound sync and store in variables
        dp = new EditableValueBuilder<Big>().build();
        dps = new EditableValueBuilder<Big>().build();
        tc = new EditableValueBuilder<Big>().build();
        lr = new EditableValueBuilder<Big>().build();
        gate.props.dynamicPage = dp;
        gate.props.dynamicPageSize = dps;
        gate.props.totalCountValue = tc;
        gate.props.loadedRowsValue = lr;

        atoms = {
            dynamicPage: boxAtom(-1),
            dynamicPageSize: boxAtom(-1),
            totalCount: boxAtom(0),
            currentPage: boxAtom(0),
            pageSize: boxAtom(10),
            limit: boxAtom(0)
        };
        const feature = new DynamicPaginationFeature(
            { add: () => {} } as any,
            config,
            atoms.dynamicPage.atom,
            atoms.dynamicPageSize.atom,
            atoms.totalCount.atom,
            atoms.currentPage.atom,
            atoms.pageSize.atom,
            atoms.limit.atom,
            gate,
            service
        );
        dispose = feature.setup();
    });
    afterEach(() => {
        dispose();
        jest.useRealTimers();
    });

    test("inbound reactions call service", () => {
        // use fake timers to advance past debounce delays
        jest.advanceTimersByTime(250);

        // change observable by updating box (use action to satisfy strict-mode)
        runInAction(() => atoms.dynamicPageSize.set(5));
        jest.advanceTimersByTime(250);
        expect(service.setPageSize).toHaveBeenCalledWith(5);

        runInAction(() => atoms.dynamicPage.set(2));
        jest.advanceTimersByTime(250);
        expect(service.setPage).toHaveBeenCalledWith(2);

        runInAction(() => atoms.totalCount.set(123));
        // total count uses autorun, no delay
        expect(service.setTotalCount).toHaveBeenCalledWith(123);
    });

    test("outbound synchronises gate props", () => {
        // props already assigned in beforeEach
        runInAction(() => atoms.currentPage.set(3));
        expect(dp.setValue).toHaveBeenCalledWith(new Big(4)); // offset -> 1-based

        runInAction(() => atoms.pageSize.set(25));
        expect(dps.setValue).toHaveBeenCalledWith(new Big(25));

        runInAction(() => atoms.totalCount.set(200));
        expect(tc.setValue).toHaveBeenCalledWith(new Big(200));

        runInAction(() => atoms.limit.set(77));
        expect(lr.setValue).toHaveBeenCalledWith(new Big(77));
    });
});
