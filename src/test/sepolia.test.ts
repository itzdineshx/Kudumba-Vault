// @vitest-environment node
import { describe, it, expect } from "vitest";
import { Contract, JsonRpcProvider, Interface } from "ethers";
import KudumbaVaultArtifact from "@/contracts/KudumbaVault.json";

const SEPOLIA_RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const SEPOLIA_CONTRACT = "0x197B2A0AB524347D91d652526494E14e82503929";

describe("Sepolia KudumbaVault contract smoke test", () => {
  it("encodes registerDocument, grantAccess, and verifyDocument ABI calls cleanly", () => {
    const iface = new Interface(KudumbaVaultArtifact.abi);
    const sampleHash = "0x" + "a".repeat(64);
    const sampleAddr = "0x000000000000000000000000000000000000dEaD";

    const regData = iface.encodeFunctionData("registerDocument", [sampleHash, "Smoke Test", "ids"]);
    const grantData = iface.encodeFunctionData("grantAccess", [sampleHash, sampleAddr, 0]);
    const verifyData = iface.encodeFunctionData("verifyDocument", [sampleHash]);

    expect(regData).toMatch(/^0x/);
    expect(grantData).toMatch(/^0x/);
    expect(verifyData).toMatch(/^0x/);
  });

  it("reads live deployed contract state on Ethereum Sepolia", async () => {
    const provider = new JsonRpcProvider(SEPOLIA_RPC, 11155111, { staticNetwork: true });
    const contract = new Contract(SEPOLIA_CONTRACT, KudumbaVaultArtifact.abi, provider);

    const code = await provider.getCode(SEPOLIA_CONTRACT);
    expect(code).not.toBe("0x");

    const sampleHash = "0x" + "0".repeat(64);
    const [exists] = await contract.verifyDocument(sampleHash);
    expect(typeof exists).toBe("boolean");

    const hasAccess = await contract.hasAccess(sampleHash, "0x000000000000000000000000000000000000dEaD");
    expect(hasAccess).toBe(false);
  }, 15000);
});
