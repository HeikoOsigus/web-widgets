import { PageControlService } from "../PageControl.service";
import { EditableValueBuilder } from "@mendix/widget-plugin-test-utils";
import { DerivedPropsGate } from "@mendix/widget-plugin-mobx-kit/main";
import { Big } from "big.js";

describe("PageControlService", () => {
    let gate: DerivedPropsGate<any>;
    let setPage: jest.Mock;
    let setPageSize: jest.Mock;
    let service: PageControlService;

    beforeEach(() => {
        gate = { props: {} } as any;
        setPage = jest.fn();
        setPageSize = jest.fn();
        service = new PageControlService(gate, setPageSize as any, setPage as any);
    });

    it("delegates setPageSize action and mirrors attribute when mapped", () => {
        const attr = new EditableValueBuilder<Big>().build();
        gate.props.dynamicPageSize = attr;

        service.setPageSize(42);
        expect(setPageSize).toHaveBeenCalledWith(42);
        expect(attr.setValue).toHaveBeenCalledWith(new Big(42));
    });

    it("delegates setPage action and mirrors dynamicPage attribute with +1 offset", () => {
        const attr = new EditableValueBuilder<Big>().build();
        gate.props.dynamicPage = attr;

        service.setPage(3);
        expect(setPage).toHaveBeenCalledWith(3);
        expect(attr.setValue).toHaveBeenCalledWith(new Big(4));
    });

    it("writes totalCountValue when requested", () => {
        const attr = new EditableValueBuilder<Big>().build();
        gate.props.totalCountValue = attr;
        service.setTotalCount(123);
        expect(attr.setValue).toHaveBeenCalledWith(new Big(123));
    });

    it("skips write when totalCountValue is missing or readOnly", () => {
        expect(() => service.setTotalCount(5)).not.toThrow(); // nothing should throw
    });
});
