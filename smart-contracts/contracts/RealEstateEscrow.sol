// SPDX-License-Identifier: MIT
pragma solidity >=0.8.21 <0.9.0;

contract RealEstateEscrow {
    enum DealStatus {
        Pending,
        Funded,
        Active,
        Completed,
        Cancelled,
        Disputed
    }

    struct Milestone {
        uint256 amount;
        bool released;
        uint64 releasedAt;
    }

    struct Deal {
        address buyer;
        address seller;
        address arbitrator;
        uint256 totalAmount;
        uint256 fundedAmount;
        uint256 releasedAmount;
        DealStatus status;
        uint64 createdAt;
        uint64 lastUpdate;
        uint256 currentMilestone;
        bool exists;
        Milestone[] milestones;
    }

    address public immutable platform;

    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _status;

    mapping(uint256 => Deal) private deals;

    event DealCreated(uint256 indexed dealId, address indexed buyer, address indexed seller, uint256 totalAmount);
    event DealFunded(uint256 indexed dealId, address indexed buyer, uint256 amount, uint256 fundedAmount);
    event MilestoneReleased(uint256 indexed dealId, uint256 indexed milestoneIndex, uint256 amount, address indexed releasedBy);
    event DealCancelled(uint256 indexed dealId, address indexed caller, uint256 refundedAmount);
    event DealCompleted(uint256 indexed dealId);
    event DealDisputed(uint256 indexed dealId, address indexed caller);
    event DisputeResolved(uint256 indexed dealId, uint256 sellerAmount, uint256 buyerAmount);

    modifier onlyPlatform() {
        require(msg.sender == platform, "not platform");
        _;
    }

    modifier onlyBuyer(uint256 dealId) {
        require(msg.sender == deals[dealId].buyer, "not buyer");
        _;
    }

    modifier onlyBuyerOrSeller(uint256 dealId) {
        Deal storage deal = deals[dealId];
        require(msg.sender == deal.buyer || msg.sender == deal.seller, "not participant");
        _;
    }

    modifier onlyArbitrator(uint256 dealId) {
        require(msg.sender == deals[dealId].arbitrator, "not arbitrator");
        _;
    }

    modifier dealExists(uint256 dealId) {
        require(deals[dealId].exists, "deal missing");
        _;
    }

    modifier nonReentrant() {
        require(_status != _ENTERED, "reentrancy");
        _status = _ENTERED;
        _;
        _status = _NOT_ENTERED;
    }

    constructor() {
        platform = msg.sender;
        _status = _NOT_ENTERED;
    }

    function createDeal(
        uint256 dealId,
        address buyer,
        address seller,
        address arbitrator,
        uint256 totalAmount,
        uint256[] calldata milestoneAmounts
    ) external onlyPlatform {
        require(!deals[dealId].exists, "deal exists");
        require(buyer != address(0) && seller != address(0) && arbitrator != address(0), "invalid parties");
        require(totalAmount > 0, "invalid total");
        require(milestoneAmounts.length > 0, "no milestones");

        Deal storage deal = deals[dealId];
        deal.buyer = buyer;
        deal.seller = seller;
        deal.arbitrator = arbitrator;
        deal.totalAmount = totalAmount;
        deal.status = DealStatus.Pending;
        deal.createdAt = uint64(block.timestamp);
        deal.lastUpdate = uint64(block.timestamp);
        deal.exists = true;

        uint256 sum;
        for (uint256 i = 0; i < milestoneAmounts.length; ++i) {
            uint256 amount = milestoneAmounts[i];
            require(amount > 0, "zero milestone");
            sum += amount;
            deal.milestones.push(Milestone({amount: amount, released: false, releasedAt: 0}));
        }
        require(sum == totalAmount, "milestones mismatch");

        emit DealCreated(dealId, buyer, seller, totalAmount);
    }

    function fundDeal(uint256 dealId)
        external
        payable
        dealExists(dealId)
        onlyBuyer(dealId)
        nonReentrant
    {
        Deal storage deal = deals[dealId];
        require(
            deal.status == DealStatus.Pending || deal.status == DealStatus.Funded,
            "bad status"
        );
        require(msg.value > 0, "no value");
        require(deal.fundedAmount + msg.value <= deal.totalAmount, "exceeds total");

        deal.fundedAmount += msg.value;
        deal.lastUpdate = uint64(block.timestamp);

        if (deal.fundedAmount == deal.totalAmount) {
            deal.status = DealStatus.Funded;
        }

        emit DealFunded(dealId, msg.sender, msg.value, deal.fundedAmount);
    }

    function releaseNextMilestone(uint256 dealId)
        external
        dealExists(dealId)
        nonReentrant
    {
        Deal storage deal = deals[dealId];
        require(
            msg.sender == deal.buyer || msg.sender == deal.arbitrator || msg.sender == platform,
            "not authorized"
        );
        require(
            deal.status == DealStatus.Funded || deal.status == DealStatus.Active,
            "not releasable"
        );
        require(deal.fundedAmount == deal.totalAmount, "not fully funded");
        require(deal.currentMilestone < deal.milestones.length, "all released");
        require(deal.status != DealStatus.Disputed, "disputed");

        uint256 index = deal.currentMilestone;
        Milestone storage milestone = deal.milestones[index];
        require(!milestone.released, "already released");

        milestone.released = true;
        milestone.releasedAt = uint64(block.timestamp);
        deal.currentMilestone += 1;
        deal.releasedAmount += milestone.amount;
        deal.lastUpdate = uint64(block.timestamp);

        if (deal.status == DealStatus.Funded) {
            deal.status = DealStatus.Active;
        }
        if (deal.currentMilestone == deal.milestones.length) {
            deal.status = DealStatus.Completed;
            emit DealCompleted(dealId);
        }

        (bool ok, ) = deal.seller.call{value: milestone.amount}("");
        require(ok, "transfer failed");

        emit MilestoneReleased(dealId, index, milestone.amount, msg.sender);
    }

    function cancelDeal(uint256 dealId)
        external
        dealExists(dealId)
        nonReentrant
    {
        Deal storage deal = deals[dealId];
        require(
            msg.sender == platform || msg.sender == deal.buyer,
            "not authorized"
        );
        require(
            deal.status == DealStatus.Pending || (deal.status == DealStatus.Funded && deal.currentMilestone == 0),
            "cannot cancel"
        );

        deal.status = DealStatus.Cancelled;
        deal.lastUpdate = uint64(block.timestamp);

        uint256 refund = deal.fundedAmount;
        deal.fundedAmount = 0;

        if (refund > 0) {
            (bool ok, ) = deal.buyer.call{value: refund}("");
            require(ok, "refund failed");
        }

        emit DealCancelled(dealId, msg.sender, refund);
    }

    function raiseDispute(uint256 dealId)
        external
        dealExists(dealId)
        onlyBuyerOrSeller(dealId)
    {
        Deal storage deal = deals[dealId];
        require(
            deal.status == DealStatus.Funded || deal.status == DealStatus.Active,
            "bad status"
        );

        deal.status = DealStatus.Disputed;
        deal.lastUpdate = uint64(block.timestamp);

        emit DealDisputed(dealId, msg.sender);
    }

    function resolveDispute(
        uint256 dealId,
        uint256 sellerAmount,
        uint256 buyerAmount
    )
        external
        dealExists(dealId)
        onlyArbitrator(dealId)
        nonReentrant
    {
        Deal storage deal = deals[dealId];
        require(deal.status == DealStatus.Disputed, "not disputed");

        uint256 remaining = deal.fundedAmount - deal.releasedAmount;
        require(remaining > 0, "no funds");
        require(sellerAmount + buyerAmount == remaining, "mismatch");

        deal.releasedAmount += remaining;
        deal.lastUpdate = uint64(block.timestamp);
        deal.status = DealStatus.Completed;

        if (sellerAmount > 0) {
            (bool okSeller, ) = deal.seller.call{value: sellerAmount}("");
            require(okSeller, "seller transfer failed");
        }
        if (buyerAmount > 0) {
            (bool okBuyer, ) = deal.buyer.call{value: buyerAmount}("");
            require(okBuyer, "buyer transfer failed");
        }

        emit DisputeResolved(dealId, sellerAmount, buyerAmount);
        emit DealCompleted(dealId);
    }

    function getDeal(uint256 dealId)
        external
        view
        dealExists(dealId)
        returns (
            address buyer,
            address seller,
            address arbitrator,
            uint256 totalAmount,
            uint256 fundedAmount,
            DealStatus status,
            uint256 milestoneTotal
        )
    {
        Deal storage deal = deals[dealId];
        return (
            deal.buyer,
            deal.seller,
            deal.arbitrator,
            deal.totalAmount,
            deal.fundedAmount,
            deal.status,
            deal.milestones.length
        );
    }

    function getMilestone(uint256 dealId, uint256 index)
        external
        view
        dealExists(dealId)
        returns (uint256 amount, bool released, uint64 releasedAt)
    {
        Deal storage deal = deals[dealId];
        require(index < deal.milestones.length, "index oob");
        Milestone storage milestone = deal.milestones[index];
        return (milestone.amount, milestone.released, milestone.releasedAt);
    }

    function getRemainingBalance(uint256 dealId)
        external
        view
        dealExists(dealId)
        returns (uint256)
    {
        Deal storage deal = deals[dealId];
        return deal.fundedAmount - deal.releasedAmount;
    }

    function milestoneLength(uint256 dealId)
        external
        view
        dealExists(dealId)
        returns (uint256)
    {
        return deals[dealId].milestones.length;
    }

    function isDealSettled(uint256 dealId)
        external
        view
        dealExists(dealId)
        returns (bool)
    {
        Deal storage deal = deals[dealId];
        return deal.status == DealStatus.Completed || deal.status == DealStatus.Cancelled;
    }
}
