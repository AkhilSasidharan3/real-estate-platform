/* eslint-disable no-console */
// Truffle exec script to seed a couple of deals and fully fund them

const RealEstateEscrow = artifacts.require('RealEstateEscrow')

// Helper: parse ETH string/number to wei BN using web3
function toWei(eth) {
  return web3.utils.toWei(String(eth), 'ether')
}

async function getExistingDeal(contract, dealId) {
  try {
    const res = await contract.getDeal(dealId)
    return {
      buyer: res.buyer || res[0],
      seller: res.seller || res[1],
      arbitrator: res.arbitrator || res[2],
      totalAmount: res.totalAmount || res[3],
      fundedAmount: res.fundedAmount || res[4],
      status: Number(res.status || res[5]),
      milestoneTotal: Number(res.milestoneTotal || res[6])
    }
  } catch (_) {
    return null
  }
}

module.exports = async function (callback) {
  try {
    const accounts = await web3.eth.getAccounts()
    if (!accounts?.length) {
      throw new Error('No accounts available from provider. Check PRIVATE_KEY or MNEMONIC settings.')
    }
    const platform = accounts[0]

    function pickAddress(envKey, fallbackIndex) {
      const fromEnv = (process.env[envKey] || '').trim()
      if (fromEnv) return fromEnv
      return accounts[fallbackIndex] || platform
    }

    const buyer = pickAddress('SEED_BUYER', 1)
    const seller = pickAddress('SEED_SELLER', 2)
    const arbitrator = pickAddress('SEED_ARBITRATOR', 3)

    const addresses = { buyer, seller, arbitrator }
    for (const [role, addr] of Object.entries(addresses)) {
      if (!web3.utils.isAddress(addr)) {
        throw new Error(`Invalid ${role} address: ${addr}. Set SEED_${role.toUpperCase()} or provide more funded accounts.`)
      }
    }

    const instance = await RealEstateEscrow.deployed()

    // Deals to create: small totals so funding is quick
    const deals = [
      {
        id: 1,
        totalEth: '1',
        milestonesEth: ['0.4', '0.6']
      },
      {
        id: 2,
        totalEth: '0.6',
        milestonesEth: ['0.2', '0.2', '0.2']
      }
    ]

    for (const d of deals) {
      const existing = await getExistingDeal(instance, d.id)
      if (!existing) {
        console.log(`Creating deal #${d.id} ...`)
        const milestoneAmounts = d.milestonesEth.map(toWei)
        await instance.createDeal(
          d.id,
          buyer,
          seller,
          arbitrator,
          toWei(d.totalEth),
          milestoneAmounts,
          { from: platform }
        )
        console.log(`Created deal #${d.id}`)
      } else {
        console.log(`Deal #${d.id} already exists`)
      }

      const afterCreate = await getExistingDeal(instance, d.id)
      const totalWei = afterCreate ? afterCreate.totalAmount.toString() : toWei(d.totalEth)
      const fundedWei = afterCreate ? afterCreate.fundedAmount.toString() : '0'

      if (fundedWei !== totalWei) {
        console.log(`Funding deal #${d.id} as buyer ${buyer} ...`)
        await instance.fundDeal(d.id, { from: buyer, value: totalWei })
        console.log(`Funded deal #${d.id}`)
      } else {
        console.log(`Deal #${d.id} already fully funded`)
      }
    }

    console.log('Seed complete.')
    callback()
  } catch (err) {
    console.error('Seed failed:', err)
    callback(err)
  }
}
