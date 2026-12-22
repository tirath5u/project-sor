# V60 Response Compatibility

Release: engine 1.6.0, MCP 0.10.0. Compared with engine 1.5.2 / MCP 0.9.1.

| Surface | Change | Client action |
| --- | --- | --- |
| REST v1 and v2 calculate, v2 compare | New optional input `gradPlusBasis`: `faq` (default) or `handbook`. | None. Requests that omit it return the same amounts as before. |
| MCP calculate_sor, compare_sor, advanced_student_estimate | Same optional input. | Refresh the tool schema. |
| `gradPlusBasisConflict` | `primary` is the method in use and `alternate` is the other one. With `handbook`, `primary.basis` is `Handbook Vol. 8 Ch. 4`. | Read `basis`. Do not assume `primary` is always the FAQ. |
| Review status | Unchanged. When the two amounts differ, the result still needs school review with either method. | Keep showing both amounts. |

`faq` subtracts the reduced Unsubsidized amount (FAQ 19-20). `handbook` subtracts the Unsubsidized amount before the reduction (Handbook Vol. 8 Ch. 4). The choice only matters for a reduced 2026-27 Grad PLUS loan with the loan limit exception. The bulk calculator and quick student estimate use the FAQ method. Ask SOR defaults to the FAQ and can pass the Handbook choice for a full calculation.
