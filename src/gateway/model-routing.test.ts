import {it,expect,vi} from "vitest";
import {executeWithFallback,resolveModelRouting,RetryableModelError} from "./model-routing";

const {profiles,fallback}=resolveModelRouting({modelProfiles:{tutoring:"claude-sonnet"}});

it("refuses sharing by default",async()=>{
  const send=vi.fn();
  await expect(executeWithFallback(["sample"],profiles.tutoring,fallback,send)).rejects.toThrow("refused");
  expect(send).not.toHaveBeenCalled();
});

it("requires separate approval for fallback",async()=>{
  const send=vi.fn().mockRejectedValue(new RetryableModelError("rate-limit"));
  await expect(executeWithFallback(["sample"],profiles.tutoring,fallback,send,
    route=>route.provider==="Anthropic")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});
